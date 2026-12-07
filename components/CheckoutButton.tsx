"use client";

import { LoadingFeedback } from "@/components/LoadingFeedback";
import { READ_TIMEOUT_MS, WAIT_DETAIL_MS, WAIT_FEEDBACK_MS, WAIT_LONG_MS } from "@/lib/loading-policy";
import { MemberCopy } from "@/components/MemberCopy";
import type { StateCode } from "@/lib/types";
import { isFreeState } from '@/lib/free-state-catalog';
import { packNavigationFor, prepNavigation } from '@/lib/prep-navigation';
import { caPaths } from "@/lib/ca-site";
import { hiPaths } from "@/lib/hi-site";

import { fetchAccount } from "@/lib/client-account";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import styles from "./CheckoutProgress.module.css";
import { EnglishForm } from "@/components/EnglishForm";
import { appendLearningReturn, learningReturn, rememberLearningReturn, type LearningReturn } from "@/lib/learning-upgrade";
import { paths } from "@/lib/paths";
import {
  CREDIT_RESTORE_NOTICE,
  ONE_TIME_DISCOUNT_NOTICE,
  REFUND_POLICY_SUMMARY,
} from "@/lib/pricing/copy";
import { STANDARD_PRICE_CENTS } from "@/lib/pricing/catalog";
import { EXAM_GUARANTEE_CENTS, LIFETIME_ACCESS_CENTS, LIFETIME_TOTAL_CENTS } from "@/lib/pricing/lifetime";
import { LIFETIME_PRO_PRODUCT_CODE } from "@/lib/pro-products";
import { formatUsd } from "@/lib/pricing/money";
import { pauseClarityRecording, pendingAnalyticsCheckout, rememberCheckoutAttempt, shouldSendProductAnalytics, type CheckoutAttempt, PRO_ITEM_ID, rememberPendingCheckout, rememberUpgradeSource, trackAnalyticsEvent, trackBeginCheckout, type CheckoutProductCode } from "@/lib/analytics";
import { paddleCheckoutFallback, paddleSuccessUrl } from "@/lib/billing/paddle-public";
import { CHECKOUT_TIMEOUT_MS, untilCheckoutAbort } from "@/lib/billing/checkout-progress";

type Breakdown = {
  listPriceCents: number;
  standardPriceCents: number;
  newcomerEligible: boolean;
  newcomerExpiresAt: string | null;
  newcomerApplied: boolean;
  newcomerDiscountCents: number;
  referralEligible: boolean;
  referralApplied: boolean;
  referralCreditAvailable: number;
  maxApplicableCredits: number;
  creditsAppliedCount: number;
  creditApplied: boolean;
  creditCents: number;
  subtotalBeforeCreditCents: number;
  finalPriceCents: number;
  display: {
    standard: string;
    newcomer: string | null;
    subtotal: string;
    credit: string | null;
    final: string;
  };
};

type Preview = {
  productCode?: string;
  newcomerOffer: { eligible: boolean; expiresAt: string | null; redeemed: boolean };
  referralDiscount: { eligible: boolean; status: string | null };
  referralCredits: { available: number; maxApplicable: number };
  breakdown: Breakdown;
};

const DISMISS_KEY = "az-newcomer-reminder-dismissed";
type CheckoutPhase = "idle" | "opening" | "preparing" | "detailed" | "slow" | "open";
type RetryQuote = { quoteId: string; applyCredit: boolean; breakdown: Breakdown };
type CheckoutResponse = {
  transactionId?: string;
  quoteId?: string;
  checkoutUrl?: string | null;
  successOrigin?: string;
  resumeOnPaymentLink?: boolean;
  url?: string;
  error?: string;
  productCode?: string;
  finalPriceCents?: number;
  paymentPending?: boolean;
};
let currentCheckout: AbortController | undefined;

function formatRemaining(ms: number) {
  if (ms <= 0) return "expired";
  const total = Math.floor(ms / 1000);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const clock = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return d > 0 ? `${d}d ${clock}` : clock;
}

export function CheckoutButton({ belowCta, ctaLabel, productCode = PRO_ITEM_ID, sourceState, checkoutAvailable = true, lifetimePage = false }: {
  belowCta?: ReactNode;
  ctaLabel?: string;
  productCode?: CheckoutProductCode;
  sourceState?: StateCode;
  checkoutAvailable?: boolean;
  lifetimePage?: boolean;
}) {
  const lifetime = productCode === LIFETIME_PRO_PRODUCT_CODE;
  const timedReturnPath = isFreeState(sourceState) ? prepNavigation[sourceState].paths.pricing : null;
  const lifetimePricingPath = sourceState === "CA" ? caPaths.pricing : sourceState === "HI" ? hiPaths.pricing :
    packNavigationFor(sourceState)?.paths.pricing ?? paths.pricing;
  const baseReturnPath = lifetime ? `${lifetimePage ? "/lifetime/" : lifetimePricingPath}#lifetime-checkout` : timedReturnPath;
  const pricingPath = usePathname() ?? paths.pricing;
  const [learning, setLearning] = useState<LearningReturn | null>(null);
  useEffect(() => setLearning(learningReturn(new URLSearchParams(window.location.search))), []);
  const returnPath = learning ? appendLearningReturn(
    pricingPath + (lifetime ? "#lifetime-checkout" : "#pro-checkout"),
    learning,
  ) : baseReturnPath;
  const termsHref = lifetime && !lifetimePage ? "#lifetime-refund-policy" : "#refund-policy";
  const registerHref = returnPath ? `${paths.register}?next=${encodeURIComponent(returnPath)}` : paths.register;
  const loginHref = returnPath ? `${paths.login}?next=${encodeURIComponent(returnPath)}` : paths.login;
  const [preview, setPreview] = useState<Preview | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [ownsLifetime, setOwnsLifetime] = useState(false);
  const [hasPendingLifetime, setHasPendingLifetime] = useState(false);
  const [checkoutClosed, setCheckoutClosed] = useState(false);
  const [applyCredit, setApplyCredit] = useState(false);
  const [policy, setPolicy] = useState(false);
  const [err, setErr] = useState("");
  const [checkoutNote, setCheckoutNote] = useState("");
  const [priceChanged, setPriceChanged] = useState(false);
  const [phase, setPhase] = useState<CheckoutPhase>("idle");
  const [retryCheckout, setRetryCheckout] = useState(false);
  const [checkoutPrice, setCheckoutPrice] = useState("");
  const [pricedCredit, setPricedCredit] = useState<boolean | null>(null);
  const [priceRevision, setPriceRevision] = useState(0);
  const busy = phase !== "idle" && phase !== "open";
  const [now, setNow] = useState(() => Date.now());
  const [dismissed, setDismissed] = useState(false);
  const [hideModal, setHideModal] = useState(false);
  const checkoutRun = useRef<AbortController>(null);
  const retryQuote = useRef<RetryQuote>(null);
  const refreshedExpiry = useRef<string | null>(null);
  const policyId = useId();
  const unavailableId = useId();
  const retryErrorId = useId();
  useEffect(() => () => checkoutRun.current?.abort(), []);

  const loadAccount = useCallback(async (signal?: AbortSignal) => {
    const response = await fetchAccount({ signal });
    if (!response.ok) throw new Error("Account unavailable");
    const me = await response.json();
    signal?.throwIfAborted();
    setSignedIn(Boolean(me.user));
    setOwnsLifetime(me.user?.lifetimePro === true || me.lifetimePro === true);
    if (!me.user) {
      retryQuote.current = null;
      setPreview(null);
    }
  }, []);

  const loadPrice = useCallback(async (credit: boolean, signal?: AbortSignal) => {
    const deadline = AbortSignal.timeout(READ_TIMEOUT_MS);
    const res = await fetch(`/api/pricing/preview/?applyCredit=${credit ? "1" : "0"}&productCode=${productCode}`, {
      cache: "no-store",
      signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
    });
    const data: Preview & { error?: string } = await res.json();
    signal?.throwIfAborted();
    if (lifetime && data.error === "LIFETIME_PRODUCT_UNAVAILABLE") {
      setCheckoutClosed(true);
      return;
    }
    if (!res.ok || !data.breakdown || (lifetime && (data.productCode !== productCode || data.breakdown.finalPriceCents !== LIFETIME_TOTAL_CENTS))) {
      throw new Error("Price unavailable");
    }
    setPreview(data);
    setPricedCredit(credit);
  }, [lifetime, productCode]);

  function showInfoError() {
    setErr("Checkout information couldn't be loaded. Please try again.");
  }

  useEffect(() => {
    const controller = new AbortController();
    void loadAccount(controller.signal).catch(() => {
      if (!controller.signal.aborted) showInfoError();
    });
    return () => controller.abort();
  }, [loadAccount]);

  useEffect(() => {
    if (lifetime) {
      setHasPendingLifetime(Boolean(pendingAnalyticsCheckout(LIFETIME_PRO_PRODUCT_CODE)));
      return;
    }
    try { setDismissed(window.localStorage.getItem(DISMISS_KEY) === "1"); } catch { /* optional display preference */ }
  }, [lifetime]);

  useEffect(() => {
    if (!signedIn || ownsLifetime || !checkoutAvailable) return;
    const controller = new AbortController();
    void loadPrice(applyCredit, controller.signal).catch(() => {
      if (!controller.signal.aborted) showInfoError();
    });
    return () => controller.abort();
  }, [applyCredit, checkoutAvailable, loadPrice, ownsLifetime, priceRevision, signedIn]);

  useEffect(() => {
    if (!signedIn || ownsLifetime || !checkoutAvailable || checkoutClosed) return;
    // Use the shared initialization promise so multiple pricing cards only warm Paddle once.
    void import("@/lib/billing/paddle-browser").then(({ loadBrowserPaddle }) => loadBrowserPaddle(true)).catch(() => undefined);
  }, [checkoutAvailable, checkoutClosed, ownsLifetime, signedIn]);

  useEffect(() => {
    if (lifetime || !preview?.breakdown.newcomerExpiresAt || !preview.breakdown.newcomerEligible) return;
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [lifetime, preview?.breakdown.newcomerExpiresAt, preview?.breakdown.newcomerEligible]);

  const remainingMs = useMemo(() => {
    const exp = preview?.breakdown.newcomerExpiresAt;
    if (!exp || !preview?.breakdown.newcomerEligible) return 0;
    return new Date(exp).getTime() - now;
  }, [preview, now]);

  useEffect(() => {
    const expiry = preview?.breakdown.newcomerExpiresAt;
    if (phase !== "idle" || !expiry || !preview?.breakdown.newcomerEligible || remainingMs > 0 || expiry === refreshedExpiry.current) return;
    refreshedExpiry.current = expiry;
    setPriceRevision((revision) => revision + 1);
  }, [phase, remainingMs, preview]);

  async function go(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!policy || currentCheckout || signedIn !== true || ownsLifetime || !checkoutAvailable || checkoutClosed || !preview || pricedCredit !== applyCredit) return;
    let attemptId: string;
    try {
      attemptId = crypto.randomUUID();
    } catch {
      setRetryCheckout(true);
      setErr("Checkout couldn't be started. Please try again.");
      return;
    }
    const run = new AbortController();
    const { signal } = run;
    currentCheckout = run;
    checkoutRun.current = run;
    const startedAt = performance.now();
    let orderAt: number | undefined;
    let paddleReadyAt: number | undefined;
    let result = "order_error";
    let loaded = false;
    let abortStage = "order";
    setPhase("opening");
    setErr("");
    setRetryCheckout(false);
    setPriceChanged(false);
    setCheckoutNote("");
    setCheckoutPrice(formatUsd(preview.breakdown.finalPriceCents));
    const preparing = window.setTimeout(() => setPhase("preparing"), WAIT_FEEDBACK_MS);
    const detail = window.setTimeout(() => setPhase("detailed"), WAIT_DETAIL_MS);
    const slow = window.setTimeout(() => setPhase("slow"), WAIT_LONG_MS);
    const deadline = window.setTimeout(() => run.abort(new DOMException("Checkout took too long", "TimeoutError")), CHECKOUT_TIMEOUT_MS);
    const stopWaiting = () => {
      window.clearTimeout(preparing);
      window.clearTimeout(detail);
      window.clearTimeout(slow);
      window.clearTimeout(deadline);
    };

    const attempt: CheckoutAttempt = {
      checkout_attempt_id: attemptId,
      product_code: productCode,
      plan: lifetime ? "lifetime" : "pro",
      state: learning?.state ?? sourceState,
      feature: learning?.feature,
      value: preview.breakdown.finalPriceCents / 100,
      currency: "USD",
    };
    const recordTiming = (outcome: string, end = performance.now()) => {
      trackAnalyticsEvent("checkout_timing", {
        ...attempt,
        checkout_result: outcome,
        checkout_stage: abortStage,
        click_to_order_ms: orderAt === undefined ? undefined : Math.round(orderAt - startedAt),
        click_to_paddle_ready_ms: paddleReadyAt === undefined ? undefined : Math.round(paddleReadyAt - startedAt),
        order_to_paddle_ready_ms: paddleReadyAt === undefined || orderAt === undefined ? undefined : Math.round(paddleReadyAt - orderAt),
        paddle_ready_to_loaded_ms: loaded && paddleReadyAt !== undefined ? Math.round(end - paddleReadyAt) : undefined,
        order_to_loaded_ms: loaded && orderAt !== undefined ? Math.round(end - orderAt) : undefined,
        click_to_loaded_ms: loaded ? Math.round(end - startedAt) : undefined,
        checkout_elapsed_ms: Math.round(end - startedAt),
      });
    };
    trackAnalyticsEvent("checkout_click", { ...attempt, entry_point: learning?.feature ?? "pricing" });

    async function handleFailure(data: CheckoutResponse, status: number) {
      if (status === 401) {
        retryQuote.current = null;
        setSignedIn(false);
        return;
      }
      if (data.error === "lifetime_already_owned") {
        retryQuote.current = null;
        setOwnsLifetime(true);
        return;
      }
      if (data.error === "LIFETIME_PRODUCT_UNAVAILABLE") {
        retryQuote.current = null;
        setCheckoutClosed(true);
        return;
      }
      if (data.error === "PRICE_CHANGED" || data.error === "expired" || data.error === "quote_not_found") {
        retryQuote.current = null;
        setPriceChanged(data.error === "PRICE_CHANGED");
        if (data.error !== "PRICE_CHANGED") setErr("Your checkout session expired. Please try again.");
        setRetryCheckout(true);
        await loadPrice(applyCredit, signal);
        return;
      }
      setRetryCheckout(true);
      if (data.error === "checkout_in_progress" || data.error === "promotion_checkout_in_progress") {
        setErr("Checkout is still being prepared. Please try again in a moment.");
      } else {
        setErr("Checkout couldn't be started. Please try again.");
      }
    }

    try {
      rememberLearningReturn(learning);
      if (learning) rememberUpgradeSource(learning.feature, learning.feature, learning.state);
      const credit = !lifetime && applyCredit;
      let quote = retryQuote.current;
      if (!quote || quote.applyCredit !== credit) {
        const quoteRes = await fetch("/api/pricing/quote/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal,
          body: JSON.stringify({ productCode, applyCredit: credit, policyAccepted: true }),
        });
        const data = await quoteRes.json();
        if (!quoteRes.ok) return await handleFailure(data, quoteRes.status);
        quote = { quoteId: data.quoteId, breakdown: data.breakdown, applyCredit: credit };
        retryQuote.current = quote;
      }
      if (lifetime && quote.breakdown.finalPriceCents !== LIFETIME_TOTAL_CENTS) throw new Error("Checkout price mismatch");
      setCheckoutPrice(formatUsd(quote.breakdown.finalPriceCents));

      const res = await fetch("/api/billing/checkout/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal,
        body: JSON.stringify({ quoteId: quote.quoteId, sourceState,
          checkoutAttemptId: shouldSendProductAnalytics() ? attempt.checkout_attempt_id : undefined }),
      });
      const data: CheckoutResponse = await res.json();
      orderAt = performance.now();
      if (!res.ok) return await handleFailure(data, res.status);
      if (!data.transactionId) {
        if (lifetime || !data.url) throw new Error("Checkout missing");
        trackBeginCheckout(quote.breakdown, undefined, productCode);
        result = "redirected";
        window.location.assign(data.url);
        return;
      }

      const transactionId = data.transactionId;
      const successOrigin = data.successOrigin ?? window.location.origin;
      if (lifetime && (data.productCode !== productCode || data.finalPriceCents !== LIFETIME_TOTAL_CENTS || !/^txn_[a-z0-9]+$/i.test(transactionId))) throw new Error("Checkout mismatch");
      if (data.quoteId && data.quoteId !== quote.quoteId) {
        // The provider can resume an existing binding. Let the API check that quote's real expiry.
        retryQuote.current = { ...quote, quoteId: data.quoteId };
      }
      if (lifetime && data.paymentPending) {
        rememberPendingCheckout(transactionId, productCode);
        result = "payment_pending";
        window.location.assign(appendLearningReturn(paddleSuccessUrl(successOrigin, true, transactionId), learning));
        return;
      }
      const amount = data.finalPriceCents ?? quote.breakdown.finalPriceCents;
      setCheckoutPrice(formatUsd(amount));
      rememberCheckoutAttempt(transactionId, { ...attempt, value: amount / 100 });
      trackBeginCheckout({ ...quote.breakdown, finalPriceCents: amount }, transactionId, productCode);
      if (lifetime) setHasPendingLifetime(true);
      const fallback = paddleCheckoutFallback(data.checkoutUrl, transactionId, window.location.host, lifetime, data.resumeOnPaymentLink);
      if (fallback) {
        result = "redirected";
        window.location.assign(appendLearningReturn(fallback, learning));
        return;
      }

      abortStage = "paddle";
      pauseClarityRecording();
      const successUrl = appendLearningReturn(paddleSuccessUrl(successOrigin, lifetime, transactionId), learning);
      const overlay = await untilCheckoutAbort(
        import("@/lib/billing/paddle-browser").then(({ showPaddleOverlay }) => showPaddleOverlay(
          transactionId, successUrl, signal,
          () => {
            loaded = true;
            stopWaiting();
            setPhase("open");
            recordTiming("loaded");
          },
          (status) => {
            if (status === "completed") {
              retryQuote.current = null;
              setCheckoutNote("Payment submitted. Waiting for confirmation.");
            } else if (lifetime) {
              setCheckoutNote("Checkout reported a payment error. You can retry in checkout.");
            }
          },
          () => { paddleReadyAt = performance.now(); },
        )),
        signal,
      );
      result = overlay;
      if (overlay === "closed") {
        if (lifetime) setCheckoutNote("Checkout closed. You can continue the same checkout.");
      } else if (overlay === "provider_error" || overlay === "unavailable") {
        if (overlay === "unavailable") trackAnalyticsEvent("checkout_init_failed", attempt);
        setRetryCheckout(true);
        setErr("Checkout couldn't be opened. Please try again.");
      }
    } catch {
      if (signal.aborted && signal.reason?.name !== "TimeoutError") {
        result = "abandoned";
        return;
      }
      result = signal.aborted ? "timeout" : (abortStage === "paddle" ? "paddle_error" : "order_error");
      trackAnalyticsEvent(abortStage === "paddle" ? "checkout_load_failed" : "checkout_init_failed", attempt);
      setRetryCheckout(true);
      setErr(signal.aborted ? "Checkout took too long to open. Please try again." : "Checkout couldn't be opened. Please try again.");
    } finally {
      stopWaiting();
      if (!loaded && result !== "abandoned") recordTiming(result);
      if (currentCheckout === run) currentCheckout = undefined;
      if (checkoutRun.current === run) checkoutRun.current = null;
      if (result !== "abandoned") setPhase("idle");
    }
  }

  const b = lifetime ? undefined : preview?.breakdown;
  const guestPrice = formatUsd(lifetime ? LIFETIME_TOTAL_CENTS : STANDARD_PRICE_CENTS);
  const ctaPrice = b ? b.display.final : guestPrice;
  const isGuest = signedIn === false;
  const unavailable = lifetime && (!checkoutAvailable || checkoutClosed);
  const checkoutLabel = lifetime ? `${hasPendingLifetime ? "Continue Checkout" : "Get Lifetime Pro"} — ${ctaPrice}` : `Get 60-Day Pro — ${ctaPrice}`;
  const showCheckoutForm = signedIn === true && !unavailable && !ownsLifetime;
  const priceReady = Boolean(preview && pricedCredit === applyCredit);
  const showWait = phase === "preparing" || phase === "detailed" || phase === "slow";
  const planName = lifetime ? "Lifetime Pro" : "60-Day Pro";
  const waitingLonger = "This is taking longer than usual. Please wait a moment.";
  const savingsCents = b ? b.listPriceCents - b.finalPriceCents : 0;
  const showSave = !isGuest && Boolean(b) && savingsCents > 0;
  const showNewcomerPromo = Boolean(signedIn && b?.newcomerApplied && !dismissed);
  const showCountdown = Boolean(signedIn && b?.newcomerEligible && remainingMs > 0 && !dismissed);
  const showDismiss = Boolean(signedIn && preview?.newcomerOffer.eligible && !dismissed);

  return (
    <div className="pricing-buy clarity-mask">
      {!lifetime && signedIn && (preview?.referralCredits.available || 0) > 0 && (preview?.referralCredits.maxApplicable || 0) > 0 && (
        <label className="notice credit-apply">
          <input type="checkbox" checked={applyCredit} disabled={phase !== "idle"}
            onChange={(e) => setApplyCredit(e.target.checked)} />{" "}
          You have {preview?.referralCredits.available} Referral Credit
          {(preview?.referralCredits.available || 0) === 1 ? "" : "s"} available. Apply{" "}
          {b?.creditApplied && b.creditsAppliedCount
            ? `${b.creditsAppliedCount} Referral Credit${b.creditsAppliedCount === 1 ? "" : "s"} (−${b.display.credit})`
            : `${preview?.referralCredits.maxApplicable} Referral Credit${(preview?.referralCredits.maxApplicable || 0) === 1 ? "" : "s"}`}
        </label>
      )}
      <section className="price-summary-card" aria-label="Price summary">
        {showDismiss && (
          <button
            type="button"
            className="newcomer-dismiss"
            aria-label="Hide newcomer offer reminder"
            onClick={() => setHideModal(true)}
          >
            ×
          </button>
        )}
        {(showNewcomerPromo || (signedIn && b?.referralApplied) || (signedIn && b?.creditApplied && (b.creditsAppliedCount || 0) > 0)) && (
          <div className={showDismiss ? "offer-badges offer-badges-dismiss" : "offer-badges"}>
            {showNewcomerPromo && <span className="offer-badge">NEW MEMBER OFFER</span>}
            {signedIn && b?.referralApplied && <span className="offer-badge">REFERRAL -10%</span>}
            {signedIn && b?.creditApplied && b.creditsAppliedCount > 0 && (
              <span className="offer-badge offer-badge-credit">
                {b.creditsAppliedCount === 1 ? "$3 CREDIT APPLIED" : `${b.creditsAppliedCount} CREDITS APPLIED`}
              </span>
            )}
          </div>
        )}
        <div className="price-hero">
          <div>
            <p className="price-hero-label">{lifetime ? "STANDARD PRICE" : (isGuest || !b ? "YOUR PRICE" : "YOUR PRICE TODAY")}</p>
            <p className="price-today" aria-label={`Your price today ${ctaPrice}`}>
              {ctaPrice}
            </p>
          </div>
          {showSave && b && (
            <p className="you-save">Save {formatUsd(savingsCents)} today</p>
          )}
        </div>
        <dl className="price-breakdown">
          {lifetime ? (
            <>
              <dt>Lifetime Pro access</dt><dd>{formatUsd(LIFETIME_ACCESS_CENTS)}</dd>
              <dt>Official exam guarantee</dt><dd>{formatUsd(EXAM_GUARANTEE_CENTS)}</dd>
            </>
          ) : (
            <><dt>Standard price</dt><dd>{b?.display.standard || guestPrice}</dd></>
          )}
          {signedIn && b?.newcomerApplied && b.display.newcomer && (
            <>
              <dt>New Member price</dt>
              <dd>{b.display.newcomer}</dd>
            </>
          )}
          {signedIn && b?.referralApplied && (
            <>
              <dt>Referral discount</dt>
              <dd>−10%</dd>
            </>
          )}
          {signedIn && b?.creditApplied && b.display.credit && (
            <>
              <dt>Referral Credits</dt>
              <dd>−{b.display.credit}</dd>
            </>
          )}
        </dl>
        {showCountdown && (
          <p className="offer-ends">
            Offer ends in <strong>{formatRemaining(remainingMs)}</strong>
          </p>
        )}
        <p className="price-assurance">
          {lifetime ? "One-time payment · All available states · No expiration" : "One-time payment · 60-day full access · No subscription · No automatic renewal"}
        </p>
      </section>

      {ownsLifetime ? (
        <p className="checkout-status" role="status">Lifetime Pro is active on your account. <Link href={paths.billing}>View Billing &amp; Access</Link></p>
      ) : unavailable ? (
        <>
          <button className="btn btn-primary pricing-cta" type="button" disabled aria-describedby={unavailableId}>
            Get Lifetime Pro — {ctaPrice}
          </button>
          <p className="checkout-status" role="status" id={unavailableId}>Lifetime checkout is currently unavailable.</p>
        </>
      ) : isGuest ? (
        lifetime ? (
          <Link className="btn btn-primary pricing-cta" href={loginHref}>Sign in to buy Lifetime Pro</Link>
        ) : (
          <Link className="btn btn-primary pricing-cta" href={registerHref}>
            <MemberCopy member={ctaLabel || "View Member Offer"}>{ctaLabel || "Create Free Account to Unlock Offer"}</MemberCopy>
          </Link>
        )
      ) : null}
      {signedIn === null && <LoadingFeedback pending={!err} label="Checking your access…" detail="Checking your account before opening checkout." onRetry={() => location.reload()} />}
      <LoadingFeedback key={priceRevision} pending={showCheckoutForm && !priceReady && !err} label="Loading your price…"
        detail="Checking the current price and any eligible discounts." onRetry={() => setPriceRevision(revision => revision + 1)} />
      {showCheckoutForm && (
        <EnglishForm onSubmit={go}>
          {signedIn && (
            <div className="policy-accept">
              <input
                id={policyId}
                name="acceptPolicy"
                type="checkbox"
                required
                data-required-message={lifetime
                  ? "Check the box to accept the Lifetime Pro exam guarantee terms before continuing."
                  : "Check the box to confirm you understand the refund and promotion terms before continuing."}
                checked={policy}
                disabled={phase !== "idle"}
                onChange={(e) => setPolicy(e.target.checked)}
              />
              <span>
                <label htmlFor={policyId}>{lifetime ? "I accept the Lifetime Pro exam guarantee terms." : "I understand the refund and promotion terms."}</label>{" "}
                <a href={termsHref}>View refund policy</a>
              </span>
            </div>
          )}
          <button
            className={["btn btn-primary pricing-cta", busy && styles.openingButton].filter(Boolean).join(" ")}
            type="submit"
            aria-label={busy ? "Opening checkout…" : undefined}
            disabled={phase !== "idle" || signedIn !== true || !priceReady}
            aria-describedby={retryCheckout && err ? retryErrorId : undefined}
          >
            {busy ? <span className={styles.buttonContent}>
              <progress className={styles.buttonSpinner} aria-label="Checkout loading" />
              Opening checkout…
            </span> : retryCheckout ? "Try again" : ctaLabel || checkoutLabel}
          </button>
          {retryCheckout && err && <p className="notice" id={retryErrorId} role="alert">{err}</p>}
        </EnglishForm>
      )}
      <div className="visually-hidden" role="status">
        {phase === "opening" ? "Opening checkout…" : showWait ? (
          phase === "slow" ? waitingLonger : `Preparing your checkout. ${planName}, ${checkoutPrice}.`
        ) : null}
      </div>
      {showWait && createPortal(
        <div className={styles.wait} aria-hidden="true">
          <span className={styles.waitRing} />
          <div>
            <p className={styles.title}>Preparing your checkout</p>
            <p className={styles.plan}>{planName} <span>·</span> <strong>{checkoutPrice}</strong></p>
            {(phase === "detailed" || phase === "slow") && <p className={styles.slow}>{phase === "slow" ? waitingLonger : "Still preparing your order and opening checkout."}</p>}
          </div>
          <span className={styles.dots}><i /><i /><i /></span>
        </div>,
        document.body,
      )}
      {belowCta}
      <p className="notice">
        <Link href={paths.contact}>Contact support</Link>
      </p>
      <div role="status">
        {priceChanged && <p className="notice">Your available price has changed.</p>}
        {checkoutNote && <p className="notice" role="status">{checkoutNote}</p>}
        {learning && <p><Link href={learning.returnTo}>Return to your sample</Link></p>}
        {err && !retryCheckout && (
          <p className="notice">
            {err}{" "}
            {(signedIn === null || (signedIn && !priceReady)) && (
              <button className="link-button" type="button" onClick={() => {
                setErr("");
                void (signedIn ? loadPrice(applyCredit) : loadAccount()).catch(showInfoError);
              }}>Try again</button>
            )}
          </p>
        )}
      </div>
      {!lifetime && isGuest && (
        <p className="notice">
          <Link href={registerHref}>Create an account</Link> or <Link href={loginHref}>sign in</Link> to see eligible
          New Member or Referral pricing.
        </p>
      )}

      {!lifetime && <div className="card pricing-policy-card" id="refund-policy">
        <h3>3-Day Unused Refund Policy</h3>
        <p>{REFUND_POLICY_SUMMARY}</p>
        <h3>One-time discount notice</h3>
        <p>{ONE_TIME_DISCOUNT_NOTICE}</p>
        {applyCredit && <p>{CREDIT_RESTORE_NOTICE}</p>}
      </div>}

      {hideModal && (
        <div className="nav-backdrop" style={{ inset: 0, zIndex: 50 }} onClick={() => setHideModal(false)}>
          <div
            className="card"
            style={{ maxWidth: 420, margin: "20vh auto", position: "relative", zIndex: 51 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Hide your newcomer offer reminder?</h2>
            <p>
              Your one-time New Member discount expires in{" "}
              {remainingMs > 0 ? formatRemaining(remainingMs) : "less than a minute"} and will not be extended once it
              expires.
            </p>
            <div className="row">
              <button className="btn btn-primary" type="button" onClick={() => setHideModal(false)}>
                Keep reminder
              </button>
              <button
                className="btn btn-ghost"
                type="button"
                onClick={() => {
                  window.localStorage.setItem(DISMISS_KEY, "1");
                  setDismissed(true);
                  setHideModal(false);
                }}
              >
                Hide reminder
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
