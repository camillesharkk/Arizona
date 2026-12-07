"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { appendLearningReturn, learningReturn, type LearningReturn } from "@/lib/learning-upgrade";
import { paths } from "@/lib/paths";
import { isAuthEmailLinkPath, pauseClarityRecording, pendingAnalyticsCheckout, rememberPendingCheckout, trackAnalyticsEvent } from "@/lib/analytics";
import { LIFETIME_PRO_PRODUCT_CODE } from "@/lib/pro-products";
import { CHECKOUT_TIMEOUT_MS, untilCheckoutAbort } from "@/lib/billing/checkout-progress";

const opened = new Set<string>();

export function PaddleCheckoutResume({ successOrigin }: { successOrigin: string }) {
  const [txn, setTxn] = useState("");
  const [status, setStatus] = useState<string | null>("Opening checkout…");
  const [retry, setRetry] = useState(0);
  const [canRetry, setCanRetry] = useState(false);
  const [learning, setLearning] = useState<LearningReturn | null>(null);

  useEffect(() => {
    if (isAuthEmailLinkPath(window.location.pathname)) return;
    const params = new URLSearchParams(window.location.search);
    const id = params.get("_ptxn") || "";
    if (!/^txn_[a-z0-9]+$/i.test(id) || opened.has(id)) return;
    const context = learningReturn(params);
    const lifetime = params.get("plan") === "lifetime" || pendingAnalyticsCheckout(LIFETIME_PRO_PRODUCT_CODE)?.transactionId === id;
    const controller = new AbortController();
    const { signal } = controller;
    const startedAt = performance.now();
    let active = true;
    opened.add(id);
    setTxn(id);
    setLearning(context);
    setCanRetry(false);
    setStatus("Opening checkout…");

    const preparing = window.setTimeout(() => setStatus("Preparing your checkout"), 1_000);
    const slow = window.setTimeout(() => setStatus("This is taking longer than usual. Please wait a moment."), 8_000);
    const deadline = window.setTimeout(() => controller.abort(new DOMException("Checkout took too long", "TimeoutError")), CHECKOUT_TIMEOUT_MS);
    const stopWaiting = () => {
      window.clearTimeout(preparing);
      window.clearTimeout(slow);
      window.clearTimeout(deadline);
    };
    const reportFailure = (message: string) => {
      setStatus(message);
      setCanRetry(true);
    };

    void untilCheckoutAbort(
      import("@/lib/billing/paddle-browser").then(({ paddleSuccessUrl, showPaddleOverlay }) => {
        signal.throwIfAborted();
        pauseClarityRecording();
        if (lifetime) rememberPendingCheckout(id, LIFETIME_PRO_PRODUCT_CODE);
        return showPaddleOverlay(
          id, appendLearningReturn(paddleSuccessUrl(successOrigin, lifetime, id), context), signal,
          () => {
            stopWaiting();
            setStatus(null);
            trackAnalyticsEvent("checkout_resume_timing", {
              plan: lifetime ? "lifetime" : "pro",
              resume_to_loaded_ms: Math.round(performance.now() - startedAt),
            });
          },
          (paymentStatus) => {
            if (paymentStatus === "completed") setStatus("Payment submitted. Waiting for confirmation.");
          },
        );
      }),
      signal,
    ).then((result) => {
      if (!active) return;
      if (result === "closed") reportFailure("Checkout closed. You can continue the same checkout.");
      if (result === "unavailable" || result === "provider_error") reportFailure("Checkout couldn't be opened. Please try again.");
    }).catch(() => {
      if (active) reportFailure(signal.aborted
        ? "Checkout took too long to open. Please try again."
        : "Checkout couldn't be opened. Please try again.");
    }).finally(() => {
      stopWaiting();
      if (active) opened.delete(id);
    });
    return () => {
      active = false;
      controller.abort();
      stopWaiting();
      opened.delete(id);
    };
  }, [successOrigin, retry]);

  if (!txn || !status) return null;
  return (
    <div className="notice wrap">
      <span role="status">{status}</span>{" "}
      {canRetry && <button type="button" className="link-button" onClick={() => setRetry((attempt) => attempt + 1)}>Try again</button>}{" "}
      {learning ? <a href={new URL(learning.returnTo, successOrigin).href}>Return to your sample</a> : <Link href={paths.contact}>Contact support</Link>}
    </div>
  );
}
