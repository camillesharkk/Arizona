"use client";

import { MemberCopy } from "@/components/MemberCopy";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Question } from "@/lib/types";
import type { Letter } from "@/lib/answer-sequence";
import { paths } from "@/lib/paths";
import { AI_LIMIT_FREE, AI_LIMIT_PRO } from "@/lib/product";
import { trackEvent } from "@/lib/analytics";
import { packFor } from "@/lib/client-pack";

const MODES = [
  { id: "explain", label: "Explain this question" },
  { id: "why-correct", label: "Why is this correct?" },
  { id: "why-wrong", label: "Why are others wrong?" },
  { id: "beginner", label: "Explain like I'm a beginner" },
  { id: "similar", label: "Similar question" },
] as const;

type Usage = {
  plan: "free" | "pro";
  used: number;
  limit: number;
  remaining: number;
};

type TutorQuestionRef = Pick<Question, "question_id" | "state"> & Partial<Pick<Question,
  "version" | "option_a" | "option_b" | "option_c" | "option_d">>;

type TutorProps = {
  q: TutorQuestionRef;
  selected?: Letter;
  completedPracticeToken?: string;
};

export function TutorPanel(props: TutorProps) {
  const [opened, setOpened] = useState(false);
  return (
    <details className="answer-explanation" onToggle={event => {
      if (event.currentTarget.open) setOpened(true);
    }}>
      <summary className="explain-toggle">AI Tutor <span aria-hidden="true">⌄</span></summary>
      {opened && <TutorControls {...props} />}
    </details>
  );
}

function TutorControls({ q, selected, completedPracticeToken }: TutorProps) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [usage, setUsage] = useState<Usage | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [answerSource, setAnswerSource] = useState("");
  const requestId = useRef(0);
  const pathname = usePathname();

  const loadUsage = useCallback(async () => {
    try {
      const res = await fetch(`/api/ai/tutor/?state=${q.state}`, { signal: AbortSignal.timeout(20000) });
      if (res.status === 401) {
        setSignedIn(false);
        setUsage(null);
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || typeof data.used !== "number") throw new Error("Invalid Tutor limits response");
      setErr("");
      if (typeof data.used === "number") {
        setSignedIn(true);
        setUsage({
          plan: data.plan === "pro" ? "pro" : "free",
          used: data.used,
          limit: data.limit,
          remaining: data.remaining,
        });
      }
    } catch {
      setErr("Could not load Tutor limits.");
    }
  }, [q.state]);

  useEffect(() => {
    loadUsage();
  }, [loadUsage]);

  useEffect(() => {
    ++requestId.current;
    setText("");
    setErr("");
    setAnswerSource("");
    setBusy(false);
    return () => { ++requestId.current; };
  }, [q.question_id, selected]);

  const atLimit = Boolean(usage && usage.remaining <= 0);
  const limit = usage?.limit ?? (usage?.plan === "pro" ? AI_LIMIT_PRO : AI_LIMIT_FREE);

  async function ask(mode: string) {
    if (atLimit || busy || !signedIn) return;
    const id = ++requestId.current;
    setBusy(true);
    setErr("");
    setText("");
    setAnswerSource("");
    try {
      const res = await fetch("/api/ai/tutor/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: q.question_id,
          questionVersion: q.version,
          state: q.state,
          selected,
          mode,
          options: q.option_a === undefined ? undefined : [q.option_a, q.option_b, q.option_c, q.option_d],
          completedPracticeToken,
        }),
        signal: AbortSignal.timeout(20000),
      });
      const data = await res.json().catch(() => null);
      if (id !== requestId.current) return;
      if (res.status === 401) setSignedIn(false);
      if (!data) throw new Error("Could not read the Tutor response. Please try again.");
      if (typeof data.used === "number" && typeof data.limit === "number") {
        setUsage({
          plan: data.plan === "pro" ? "pro" : usage?.plan || "free",
          used: data.used,
          limit: data.limit,
          remaining: data.remaining ?? Math.max(0, data.limit - data.used),
        });
      }
      if (!res.ok) {
        setErr(data.error || "Could not explain this question. Please try again.");
        return;
      }
      setText(data.text);
      setAnswerSource(data.provider === "deepseek" ? "AI-generated explanation."
        : data.fallbackReason === "local" ? "Local explanation from the verified study material."
        : "The AI service was unavailable. A local explanation from the verified study material is shown. This delivered answer uses one Tutor request.");
      trackEvent("ai_tutor_use", {
        provider: data.provider === "deepseek" ? "deepseek" : "grounded-fallback",
        plan: data.plan === "pro" ? "pro" : "free",
        mode,
      });
    } catch (error) {
      if (id === requestId.current) setErr(error instanceof Error && error.name === "TimeoutError"
        ? "The Tutor request timed out. Please try again."
        : "Could not reach the Tutor or read its response. Please try again.");
    } finally {
      if (id === requestId.current) setBusy(false);
    }
  }

  return (
    <div className="explain">
      {signedIn && usage && (
        <p className="ai-usage" aria-live="polite">
          AI uses today: {usage.used} / {usage.limit}
          <span className="visually-hidden">. AI uses today: {usage.used} of {usage.limit}.</span>
        </p>
      )}
      <p className="notice">
        <MemberCopy member={<>Explanations are included. Each delivered Tutor answer uses 1 request from your daily allowance.</>}>
          Explanations stay free. Each delivered Tutor answer uses 1 request. Free accounts get {AI_LIMIT_FREE} a day; Pro gets {AI_LIMIT_PRO}.
        </MemberCopy>
      </p>
      {signedIn === null && !err && <p role="status">Checking Tutor access…</p>}
      {signedIn === null && err && <button className="btn btn-ghost" type="button" onClick={loadUsage}>Retry Tutor access</button>}
      {signedIn === false && <p><Link href={`${paths.login}?next=${encodeURIComponent(pathname + window.location.search + window.location.hash)}`}>Sign in to use Tutor</Link></p>}
      {atLimit && usage?.plan === "free" && (
        <div className="ai-limit-notice">
          <p>You&apos;ve used all {AI_LIMIT_FREE}<MemberCopy member={<> starter Tutor requests for today.</>}> free Tutor requests for today.</MemberCopy></p>
          <p>Upgrade to Pro for up to {AI_LIMIT_PRO} Tutor requests per day.</p>
          <Link className="btn btn-primary" href={packFor(q.state)?.paths.pricing || paths.pricing}>
            Unlock Pro — {AI_LIMIT_PRO}/day
          </Link>
        </div>
      )}
      {atLimit && usage?.plan === "pro" && (
        <p className="ai-limit-notice">
          You&apos;ve used all {limit} Pro Tutor requests for today. Please try again tomorrow.
        </p>
      )}
      {signedIn === true && <div className="row">
        {MODES.map((m) => (
          <button
            key={m.id}
            className="chip"
            type="button"
            disabled={busy || atLimit || !signedIn}
            aria-disabled={busy || atLimit || !signedIn}
            onClick={() => ask(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>}
      {busy && <p role="status">Loading Tutor answer…</p>}
      {err && <p className="form-error" role="alert">{err}</p>}
      {answerSource && <p role="status">{answerSource}</p>}
      {text && <p style={{ whiteSpace: "pre-wrap" }}>{text}</p>}
    </div>
  );
}
