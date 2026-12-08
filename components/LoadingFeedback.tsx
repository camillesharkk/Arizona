"use client";

import { useEffect, useState } from "react";
import { WAIT_DETAIL_MS, WAIT_FEEDBACK_MS, WAIT_LONG_MS, waitingPhase, type WaitingPhase } from "@/lib/loading-policy";

export function useWaitingPhase(pending: boolean) {
  const [phase, setPhase] = useState<WaitingPhase>("initial");
  useEffect(() => {
    setPhase("initial");
    if (!pending) return;
    const started = performance.now();
    const timers = [WAIT_FEEDBACK_MS, WAIT_DETAIL_MS, WAIT_LONG_MS].map(delay =>
      window.setTimeout(() => setPhase(waitingPhase(Math.max(delay, performance.now() - started))), delay),
    );
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [pending]);
  return pending ? phase : "initial";
}

export function HeaderAccessFeedback() {
  return <div className="header-auth-placeholder">
    <div className="header-auth-feedback">
      <LoadingFeedback pending label="Checking your access…" detail="Verifying your account session." onRetry={() => location.reload()} />
    </div>
  </div>;
}

export function LoadingFeedback({ pending, label, detail, onRetry, onBack, variant = "inline" }: {
  pending: boolean;
  label: string;
  detail?: string;
  onRetry?: () => void;
  onBack?: () => void;
  variant?: "inline" | "panel" | "centered";
}) {
  const phase = useWaitingPhase(pending);
  return (
    <div className={variant === "centered" && pending ? "feature-wait" : variant === "panel" && pending ? "card wait-panel" : undefined}>
      {variant === "panel" && (phase === "loading" || phase === "detailed") && (
        <section className="wait-skeleton" aria-busy="true" aria-hidden="true" inert>
          <h2 /><p />
        </section>
      )}
      <div role="status" data-wait-phase={phase}>
        {phase !== "initial" && <span className="loading-row">
          {phase !== "long" && <span className="spinner wait-spinner" aria-hidden="true" />}
          {phase === "long" ? "This is taking longer than usual." : label}
        </span>}
        {detail && (phase === "detailed" || phase === "long") && <small>{detail}</small>}
      </div>
      {phase === "long" && (onRetry || onBack) && <div className="row wait-actions">
        {onRetry && <button type="button" className="btn btn-ghost" onClick={onRetry}>Try again</button>}
        {onBack && <button type="button" className="btn btn-ghost" onClick={onBack}>Go back</button>}
      </div>}
    </div>
  );
}
