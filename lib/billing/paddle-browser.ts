"use client";

import { getPaddleInstance, type Environments, type Paddle, type PaddleEventData } from "@paddle/paddle-js";
import { checkoutAttemptFor, notifyCheckoutChange, pauseClarityRecording, pendingAnalyticsCheckout, PRO_ITEM_ID, trackAnalyticsEvent, validCheckoutAttemptId } from "../analytics.ts";
import { stateByCode } from "../states.ts";
import { LIFETIME_PRO_PRODUCT_CODE } from "../pro-products.ts";
import { PADDLE_OVERLAY_SETTINGS, paddleSuccessUrl, paddleCheckoutStage } from "./paddle-public.ts";

export { PADDLE_OVERLAY_SETTINGS, paddleSuccessUrl };

function publicPaddleEnv(): Environments | null {
  const raw = String(process.env.NEXT_PUBLIC_PADDLE_ENV || "").trim().toLowerCase();
  if (raw === "sandbox" || raw === "production") return raw;
  return null;
}

function publicPaddleToken() {
  return String(process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN || "").trim();
}

export function paddleBrowserConfig():
  | { ok: true; environment: Environments; token: string }
  | { ok: false; error: string } {
  const token = publicPaddleToken();
  const environment = publicPaddleEnv();
  if (!token || !environment) return { ok: false, error: "PADDLE_CLIENT_UNAVAILABLE" };
  return { ok: true, environment, token };
}

let paddleInit: Promise<Paddle | undefined> | null = null;

export type PaddleCheckoutNotice = {
  name?: string;
  transactionId?: string;
  checkoutId?: string;
  code?: string;
  detail?: string;
};

const checkoutWatchers = new Set<(event: PaddleCheckoutNotice) => void>();

export function watchPaddleCheckout(cb: (event: PaddleCheckoutNotice) => void) {
  checkoutWatchers.add(cb);
  return () => {
    checkoutWatchers.delete(cb);
  };
}

const checkoutEvents = new Map<string, Set<string>>();

function onPaddleCheckoutEvent(event: PaddleEventData) {
  const raw = event as PaddleEventData & { code?: string; detail?: string; data?: { code?: string; detail?: string } };
  const notice: PaddleCheckoutNotice = {
    name: event?.name,
    transactionId: event?.data?.transaction_id,
    checkoutId: event?.data?.id,
    code: raw.code || raw.data?.code,
    detail: raw.detail || raw.data?.detail,
  };
  for (const cb of checkoutWatchers) cb(notice);
  // This only requests server verification. The browser completion event is not proof of payment.
  if (event?.name === "checkout.completed") notifyCheckoutChange();
  if (event?.name === "checkout.loaded") pauseClarityRecording();
  if (!notice.transactionId) return; // Error payloads without a transaction are handled by the active overlay.
  const transactionId = notice.transactionId;
  const attempt = checkoutAttemptFor(transactionId);
  const custom = event.data?.custom_data as Record<string, unknown> | null | undefined;
  const providerAttemptId = validCheckoutAttemptId(custom?.checkout_attempt_id) ? custom.checkout_attempt_id : undefined;
  const key = attempt?.checkout_attempt_id ?? providerAttemptId ?? transactionId;
  const seen = checkoutEvents.get(key) ?? new Set<string>();
  checkoutEvents.set(key, seen);
  if (notice.name === "checkout.completed") seen.add("completed");
  const stage = paddleCheckoutStage(notice.name, seen.has("checkout_open"), seen.has("completed"));
  if (!stage || seen.has(stage)) return;
  seen.add(stage);
  const lifetime = custom?.product_code === LIFETIME_PRO_PRODUCT_CODE ||
    pendingAnalyticsCheckout(LIFETIME_PRO_PRODUCT_CODE)?.transactionId === transactionId;
  const state = typeof custom?.source_state === "string" ? stateByCode(custom.source_state)?.code : undefined;
  trackAnalyticsEvent(stage, {
    product_code: lifetime ? LIFETIME_PRO_PRODUCT_CODE : PRO_ITEM_ID,
    plan: lifetime ? "lifetime" : "pro",
    state,
    checkout_attempt_id: providerAttemptId,
    ...attempt,
    transaction_id: transactionId,
  });
}

const PADDLE_SCRIPT = "https://cdn.paddle.com/paddle/v2/paddle.js";

/** A failed or timed-out script load can be retried in place. */
function loadPaddleScript(warm: boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = PADDLE_SCRIPT;
    script.async = true;
    if (warm) script.setAttribute("fetchpriority", "low");

    const fail = () => {
      window.clearTimeout(deadline);
      script.remove();
      reject(new Error("Paddle.js could not be loaded"));
    };
    const deadline = window.setTimeout(fail, 15_000);
    script.addEventListener("error", fail, { once: true });
    script.addEventListener("load", () => {
      window.clearTimeout(deadline);
      if (getPaddleInstance()) resolve();
      else fail();
    }, { once: true });
    document.head.append(script);
  });
}

export function loadBrowserPaddle(warm = false): Promise<Paddle | undefined> {
  const cfg = paddleBrowserConfig();
  if (!cfg.ok) return Promise.resolve(undefined);
  paddleInit ??= (async () => {
    if (!getPaddleInstance()) await loadPaddleScript(warm);
    const paddle = getPaddleInstance();
    if (!paddle) throw new Error("Paddle.js is unavailable");

    if (paddle.Initialized) {
      paddle.Update({ eventCallback: onPaddleCheckoutEvent });
    } else {
      paddle.Environment.set(cfg.environment);
      paddle.Initialize({ token: cfg.token, eventCallback: onPaddleCheckoutEvent });
    }
    return paddle;
  })().catch((error) => {
    paddleInit = null;
    throw error;
  });
  return paddleInit;
}

let previousCheckoutId: string | undefined;
let activeOverlay = false;

export type PaddleOverlayResult = "closed" | "completed" | "provider_error" | "unavailable";

export async function showPaddleOverlay(
  transactionId: string,
  successUrl: string,
  signal: AbortSignal,
  onLoaded: () => void,
  onPaymentStatus: (status: "completed" | "payment_error") => void,
  onReady?: () => void,
): Promise<PaddleOverlayResult> {
  const instance = await loadBrowserPaddle();
  signal.throwIfAborted();
  if (!instance) return "unavailable";
  if (activeOverlay) return "provider_error";
  activeOverlay = true;

  return new Promise((resolve, reject) => {
    let loaded = false;
    let completed = false;
    let checkoutId: string | undefined;
    const cleanup = () => {
      activeOverlay = false;
      if (checkoutId) previousCheckoutId = checkoutId;
      stop();
      signal.removeEventListener("abort", onAbort);
    };
    const close = () => {
      try { instance.Checkout.close(); } catch { /* The frame may already be closed. */ }
    };
    const onAbort = () => {
      cleanup();
      close();
      reject(signal.reason);
    };
    const stop = watchPaddleCheckout((event) => {
      if (event.transactionId && event.transactionId !== transactionId) return;
      if (event.checkoutId && checkoutId && event.checkoutId !== checkoutId) return;
      switch (event.name) {
        case "checkout.loaded":
          if (loaded || event.transactionId !== transactionId) return;
          loaded = true;
          checkoutId = event.checkoutId;
          onLoaded();
          break;
        case "checkout.completed":
          if (event.transactionId !== transactionId) return;
          completed = true;
          onPaymentStatus("completed");
          break;
        case "checkout.closed":
          if (event.transactionId !== transactionId) return;
          if (!loaded && event.checkoutId && event.checkoutId === previousCheckoutId) return;
          cleanup();
          resolve(completed ? "completed" : "closed");
          break;
        case "checkout.error":
        case "checkout.failed":
          cleanup();
          close();
          resolve("provider_error");
          break;
        case "checkout.payment.failed":
        case "checkout.payment.error":
          onPaymentStatus("payment_error");
          break;
      }
    });
    signal.addEventListener("abort", onAbort, { once: true });
    try {
      onReady?.();
      instance.Checkout.open({ transactionId, settings: { ...PADDLE_OVERLAY_SETTINGS, successUrl } });
    } catch (error) {
      cleanup();
      close();
      reject(error);
    }
  });
}
