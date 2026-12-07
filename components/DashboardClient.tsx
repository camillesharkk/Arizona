"use client";

import { LearningUpgrade } from "@/components/LearningUpgrade";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { parseStateCookie } from "@/lib/site-state";
import { stateByCode } from "@/lib/states";
import { paths } from "@/lib/paths";
import { topicLabel } from "@/lib/quiz-ui";
import type { StateCode, TopicId } from "@/lib/types";
import { readinessScore } from "@/lib/stats";
import type { ExamRow, QuestionStat, UserRow } from "@/lib/store/types";
import { ProAccessNote, formatProUntil } from "@/components/ProAccessNote";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { READ_TIMEOUT_MS } from "@/lib/loading-policy";
import { useResolvedState, useSavedState } from "@/components/SavedState";
import { WrongAnswersLink } from "@/components/WrongAnswersLink";
import { caPaths } from "@/lib/ca-site";
import { isFreeState } from '@/lib/free-state-catalog';
import { packFor } from "@/lib/client-pack";
import { examState } from "@/lib/ca-daily-shape";
import { hiPaths } from "@/lib/hi-site";
import { isLifetimePurchaseConfirmed, pendingAnalyticsCheckout, recoverPendingPurchase, type AnalyticsPaidOrder } from "@/lib/analytics";
import { LIFETIME_PRO_PRODUCT_CODE } from "@/lib/pro-products";
import { appendLearningReturn, learningReturn, readLearningReturn, rememberLearningReturn } from "@/lib/learning-upgrade";
import { lifetimeReturnTransaction, paddleSuccessUrl } from "@/lib/billing/paddle-public";
import { notifyAccountProfileChanged } from "@/lib/client-account";
import { syncGuestProgress } from "@/lib/ca-sync";
import { clientStatePro } from "@/lib/state-pro";

const ACCESS_POLL_MS = 1000;
const ACCESS_POLL_MAX = 10;
const ACCESS_POLL_WINDOW_MS = 20000;
const ACCESS_REQUEST_MS = 6000;

type ProgressPayload = {
  stats: QuestionStat[];
  exams: ExamRow[];
  user: UserRow | null;
  lifetimePro?: boolean;
  arizonaPro?: boolean;
  californiaPro?: boolean;
  hawaiiPro?: boolean;
  ncPro?: boolean;
  connecticutPro?: boolean;
  connecticutProExpiresAt?: string | null;
  ncPlanExpiresAt?: string | null;
  indianaPro?: boolean;
  indianaProExpiresAt?: string | null;
};

type CheckoutPhase = "boot" | "off" | "activating" | "activated" | "timeout" | "session";

type AccessPayload = {
  accountId?: string;
  lifetimePro?: boolean;
  ncPro?: boolean;
  connecticutPro?: boolean;
  connecticutProExpiresAt?: string | null;
  arizonaPro?: boolean;
  californiaPro?: boolean;
  hawaiiPro?: boolean;
  indianaPro?: boolean;
  indianaProExpiresAt?: string | null;
  planExpiresAt?: string | null;
  californiaPlanExpiresAt?: string | null;
  hawaiiPlanExpiresAt?: string | null;
  orders?: AnalyticsPaidOrder[];
};

function proForState(row: { arizonaPro?: boolean; californiaPro?: boolean; hawaiiPro?: boolean; ncPro?: boolean; connecticutPro?: boolean; indianaPro?: boolean } | null | undefined, state: string) {
  return clientStatePro(row, state);
}

function clearCheckoutQuery() {
  const url = new URL(window.location.href);
  if (url.searchParams.get("checkout") !== "success") return;
  url.searchParams.delete("checkout");
  if (url.searchParams.get("plan") === "lifetime") {
    url.searchParams.delete("plan");
    url.searchParams.delete("txn");
  }
  const search = url.searchParams.toString();
  window.history.replaceState(null, "", `${url.pathname}${search ? `?${search}` : ""}${url.hash}`);
}

function trackPaidAccess(access: AccessPayload) {
  recoverPendingPurchase(Array.isArray(access.orders) ? access.orders : [], access.lifetimePro === true);
}

async function readAccess(res: Response): Promise<AccessPayload | null> {
  return res.json().catch(() => null);
}

export function DashboardClient() {
  const savedState = useResolvedState(useSavedState());
  const requestedState = parseStateCookie(useSearchParams().get("state"));
  const [selectedState, setSelectedState] = useState<StateCode | null>(null);
  const [data, setData] = useState<ProgressPayload | null>(null);
  const activityByState = new Map<StateCode, number>();
  function trackActivity(state: StateCode, time: string | null) {
    const timestamp = time ? Date.parse(time) || 0 : 0;
    activityByState.set(state, Math.max(activityByState.get(state) ?? 0, timestamp));
  }
  for (const stat of data?.stats ?? []) trackActivity(parseStateCookie(stat.state) ?? "AZ", stat.lastAt);
  for (const exam of data?.exams ?? []) trackActivity(examState(exam.mode), exam.at);
  const latestStates = [...activityByState].sort(([, a], [, b]) => b - a).map(([code]) => code);
  const state = selectedState ?? requestedState ?? savedState ?? latestStates[0] ?? "AZ";
  const historyStates = [...new Set([state, ...latestStates])];
  const site = packFor(state)?.paths || (state === "HI" ? hiPaths : state === "CA" ? caPaths : paths);
  const [loaded, setLoaded] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(true);
  const [progressRetry, setProgressRetry] = useState(0);
  const [progressTimedOut, setProgressTimedOut] = useState(false);
  const [failed, setFailed] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const [checkEmail, setCheckEmail] = useState(false);
  const [checkoutPhase, setCheckoutPhase] = useState<CheckoutPhase>("boot");
  const [accessRetry, setAccessRetry] = useState(0);
  const [checkingLifetime, setCheckingLifetime] = useState(false);
  const [signInReturn, setSignInReturn] = useState<string>(paths.dashboard);
  const [activatedLifetime, setActivatedLifetime] = useState(false);
  const grantedRef = useRef(false);

  const applyProAccess = useCallback((access: AccessPayload) => {
    grantedRef.current = true;
    setActivatedLifetime(access.lifetimePro === true);
    trackPaidAccess(access);
    setData((prev) => {
      if (access.accountId && prev?.user?.id !== access.accountId) return null;
      if (!prev?.user) {
        return prev ? { ...prev, arizonaPro: true, lifetimePro: access.lifetimePro === true } : prev;
      }
      return {
        ...prev,
        arizonaPro: true,
        lifetimePro: access.lifetimePro === true,
        user: {
          ...prev.user,
          plan: "pro",
          planExpiresAt: access.lifetimePro ? null : (access.planExpiresAt ?? prev.user.planExpiresAt),
        },
      };
    });
    setCheckoutPhase("activated");
    notifyAccountProfileChanged();
    clearCheckoutQuery();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setCheckEmail(params.get("checkEmail") === "1");
    const pending = params.get("checkout") === "success";
    const learning = (pending || params.get("upgraded") === "1") ? learningReturn(params) ?? readLearningReturn() : null;
    let cancelled = false;
    const controller = new AbortController();
    setLoadingProgress(true);
    setProgressTimedOut(false);

    async function readProgress() {
      const response = await fetch("/api/progress/", { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(READ_TIMEOUT_MS)]) });
      if (response.status === 401) return null;
      const progress = await response.json().catch(() => null) as ProgressPayload | null;
      if (!response.ok || !progress?.user || !Array.isArray(progress.stats) || !Array.isArray(progress.exams)) throw new Error("progress");
      return progress;
    }

    async function loadProgress() {
      let owner = "";
      try {
        const progress = await readProgress();
        if (cancelled) return;
        if (!progress?.user) {
          setData(null);
          setFailed(false);
          return;
        }
        owner = progress.user.id;
        if (!pending && learning && proForState(progress, learning.state)) {
          rememberLearningReturn(null);
          window.location.replace(learning.returnTo);
          return;
        }
        setData({ ...progress, arizonaPro: pending && grantedRef.current ? true : progress.arizonaPro });
        setFailed(false);
      } catch (error) {
        if (!cancelled) {
          setFailed(true);
          setProgressTimedOut(error instanceof DOMException && error.name === "TimeoutError");
        }
      } finally {
        if (!cancelled) {
          setLoaded(true);
          setLoadingProgress(false);
        }
      }
      if (!owner || cancelled) return;
      try {
        const imports = await syncGuestProgress(owner);
        if (cancelled) return;
        setSyncMessage(imports.find(result => result.pending)?.message || "");
        if (!imports.some(result => result.imported)) return;
        const current = await readProgress();
        if (cancelled) return;
        setData(current?.user?.id === owner ? { ...current, arizonaPro: pending && grantedRef.current ? true : current.arizonaPro } : null);
      } catch {
        if (!cancelled) setSyncMessage("Could not refresh the synced records. Retry to check your saved progress.");
      }
    }

    void loadProgress();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [progressRetry]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") !== "success") {
      setCheckoutPhase(previous => previous === "boot" ? "off" : previous);
      return;
    }
    const learning = learningReturn(params) ?? readLearningReturn();
    const lifetimeCheckout = params.get("plan") === "lifetime";
    setCheckingLifetime(lifetimeCheckout);
    const returnedId = lifetimeCheckout ? lifetimeReturnTransaction(params) : null;
    const pendingLifetime = returnedId ? { transactionId: returnedId }
      : lifetimeCheckout ? pendingAnalyticsCheckout(LIFETIME_PRO_PRODUCT_CODE) : null;
    const returnUrl = new URL(appendLearningReturn(paddleSuccessUrl(window.location.origin, lifetimeCheckout, returnedId ?? undefined), learning));
    setSignInReturn(returnUrl.pathname + returnUrl.search);

    const controller = new AbortController();
    const windowSignal = AbortSignal.any([controller.signal, AbortSignal.timeout(ACCESS_POLL_WINDOW_MS)]);
    let delay: number | undefined;
    let stopDelay: (() => void) | undefined;
    async function pollAccess() {
      for (let attempt = 0; attempt < ACCESS_POLL_MAX && !windowSignal.aborted; attempt += 1) {
        const res = await fetch("/api/billing/access/?summary=1", {
          cache: "no-store",
          signal: AbortSignal.any([windowSignal, AbortSignal.timeout(ACCESS_REQUEST_MS)]),
        }).catch(() => null);
        if (windowSignal.aborted) break;
        if (res?.status === 401) {
          setCheckoutPhase("session");
          return;
        }
        const access = res?.ok ? await readAccess(res) : null;
        if (windowSignal.aborted) break;
        const confirmed = lifetimeCheckout
          ? Boolean(access && isLifetimePurchaseConfirmed(pendingLifetime, access.orders ?? [], access.lifetimePro === true))
          : Boolean(access && proForState(access, learning?.state ?? "AZ"));
        if (access && confirmed) {
          applyProAccess(access);
          if (learning) {
            rememberLearningReturn(null);
            window.location.replace(learning.returnTo);
          }
          return;
        }
        if (attempt < ACCESS_POLL_MAX - 1) {
          await new Promise<void>(resolve => {
            stopDelay = resolve;
            delay = window.setTimeout(resolve, ACCESS_POLL_MS);
          });
        }
      }
      if (!controller.signal.aborted) setCheckoutPhase("timeout");
    }

    setCheckoutPhase("activating");
    void pollAccess();
    return () => {
      controller.abort();
      if (delay !== undefined) window.clearTimeout(delay);
      stopDelay?.();
    };
  }, [accessRetry, applyProAccess]);

  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (!event.persisted) return;
      grantedRef.current = false;
      setActivatedLifetime(false);
      setCheckoutPhase("off");
      setData(null);
      setLoaded(false);
      setSyncMessage("");
      setProgressRetry(n => n + 1);
      setAccessRetry(n => n + 1);
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const retryProgress = () => {
    setFailed(false);
    setProgressRetry(n => n + 1);
  };
  const retryAccess = () => {
    setCheckoutPhase("activating");
    setAccessRetry((n) => n + 1);
  };
  const activating = checkoutPhase === "activating" || checkoutPhase === "timeout";
  const lifetimePro = data?.lifetimePro === true || activatedLifetime;
  const isAzPro = Boolean(lifetimePro || proForState(data, state ?? "AZ") || (state === "AZ" && data?.user?.plan === "pro") || checkoutPhase === "activated");

  useEffect(() => {
    if (!loaded || !data?.user || !isAzPro || !isFreeState(state) || packFor(state)?.freeLaunch) return;
    void fetch('/api/billing/pro-usage/', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ featureCode: 'advanced_analytics', state }) }).catch(() => undefined);
  }, [loaded, data?.user?.id, isAzPro, state]);

  const progressFeedback = <LoadingFeedback pending={loadingProgress}
    label={data?.user ? "Updating your progress…" : "Loading your progress…"}
    detail="Loading your saved attempts and scores."
    onRetry={retryProgress} variant={data?.user ? "inline" : "panel"} />;
  const progressFailure = failed && <div className="card">
    <p className="form-error" role="alert">{progressTimedOut ? "Loading your progress timed out." : "Could not load this dashboard."}</p>
    <button className="btn btn-primary" type="button" onClick={retryProgress}>Retry</button>
  </div>;

  if (checkoutPhase === "session") {
    return (
      <div className="card">
        <p>Your session needs to be refreshed.</p>
        <p>Please sign in again to check your Pro access.</p>
        <Link className="btn btn-primary" href={`${paths.login}?next=${encodeURIComponent(signInReturn)}`}>
          Sign in
        </Link>
      </div>
    );
  }

  if (activating && !data?.user) {
    return <CheckoutStatus phase={checkoutPhase} lifetime={checkingLifetime} onRefresh={retryAccess} />;
  }

  if (!loaded || checkoutPhase === "boot") return progressFeedback;
  if (failed && !data?.user) return progressFailure;

  if (checkoutPhase === "activated" && !data?.user) {
    return (
      <div className="card">
        <p className="notice">{activatedLifetime ? "Lifetime Pro is now active." : "Pro activated successfully."}</p>
      </div>
    );
  }

  if (!activating && !data?.user) {
    return (
      <div className="card">
        <p>Sign in to view your study progress, scores, and saved mistakes.</p>
        <Link className="btn btn-primary" href={`${paths.login}?next=${encodeURIComponent(signInReturn)}`} prefetch={false}>
          Sign in
        </Link>
      </div>
    );
  }

  const user = data!.user!;
  const stats = (data!.stats || []).filter(row => (parseStateCookie(row.state) ?? "AZ") === state);
  const exams = (data!.exams || []).filter(row => examState(row.mode) === state);
  const answered = stats.reduce((n, s) => n + s.rightCount + s.wrongCount, 0);
  const right = stats.reduce((n, s) => n + s.rightCount, 0);
  const acc = answered ? Math.round((right / answered) * 100) : 0;
  const fullState = isFreeState(state) && !packFor(state)?.freeLaunch;
  const byTopic = new Map<string, { r: number; w: number }>();
  stats.forEach((s) => {
    const key = state === "IN" || fullState ? s.chapter || s.topic : s.topic;
    const cur = byTopic.get(key) || { r: 0, w: 0 };
    cur.r += s.rightCount;
    cur.w += s.wrongCount;
    byTopic.set(key, cur);
  });
  const ready = readinessScore(stats, exams);
  const showAsPro = isAzPro;
  const hideFreePlan = activating && !showAsPro;
  const weakPlan = [...byTopic.entries()]
    .map(([id, v]) => ({ id, acc: v.r + v.w ? Math.round((v.r / (v.r + v.w)) * 100) : 100, missed: v.w }))
    .sort((a, b) => a.acc - b.acc)
    .slice(0, 3);
  const planLabel = lifetimePro ? "Lifetime Pro" : isAzPro ? "Pro" : hideFreePlan ? "…" : "Free";
  const bestScore = exams.length ? Math.max(...exams.map((row) => row.score)) : null;
  const lastStudy = [...stats.map((row) => row.lastAt), ...exams.map((row) => row.at)].filter(Boolean).sort().at(-1) || null;

  return (
    <div className="grid">
      {progressFeedback}
      {progressFailure}
      {syncMessage && <p className="notice" role="status">{syncMessage} <button type="button" className="link-button" onClick={retryProgress}>Retry sync</button></p>}
      {checkEmail && <p className="notice">Check your inbox for a verification email, then click the link.</p>}
      {checkoutPhase === "activated" && <p className="notice" role="status">{activatedLifetime ? "Lifetime Pro is now active." : "Pro activated successfully."}</p>}
      {activating && <CheckoutStatus phase={checkoutPhase} lifetime={checkingLifetime} onRefresh={retryAccess} />}
      {historyStates.length > 1 && <label className="tool-row">
        Progress state
        <select value={state} onChange={event => setSelectedState(parseStateCookie(event.target.value))}>
          {historyStates.map(code => <option key={code} value={code}>{stateByCode(code)?.name ?? code}</option>)}
        </select>
      </label>}
      <div className="grid grid-4 stats-mobile">
        <div className="stat"><b>{answered}</b><span>Answers</span></div>
        <div className="stat"><b>{acc}%</b><span>Accuracy</span></div>
        <div className="stat"><b>{user.streakDays}</b><span>{state === "IN" || fullState ? "Account streak" : "Day streak"}</span></div>
        <div className="stat"><b>{planLabel}</b><span>Plan</span></div>
      </div>
      {!lifetimePro && state === "IN" && data?.indianaPro && data.indianaProExpiresAt ? <p className="notice">All-state Pro · Active until {new Date(data.indianaProExpiresAt).toLocaleDateString("en-US")}</p> : null}
      {showAsPro && (
        <div className="card">
          {state === "NC" && !lifetimePro ? <p>North Carolina Pro{data?.ncPlanExpiresAt ? ` · Active until ${formatProUntil(data.ncPlanExpiresAt)}` : ""}</p> : <ProAccessNote plan="pro" lifetimePro={lifetimePro} planExpiresAt={user.planExpiresAt} purchaseEnabled={packFor(state)?.purchaseEnabled !== false} />}
        </div>
      )}
      <div className="card">
        <h2>{state === "IN" ? "Indiana practice history" : `${fullState ? "Practice readiness" : "Exam readiness"} ${showAsPro ? `${ready}%` : ""}`}</h2>
        <p>Best score {bestScore ?? "—"}% · Tests taken {exams.length} · Last study {lastStudy?.slice(0, 10) || "—"}</p>
      </div>
      {!showAsPro && !hideFreePlan && <LearningUpgrade feature="exam_readiness" stateCode={state} returnTo={paths.dashboard + "?state=" + state} />}
      {showAsPro && weakPlan.length > 0 && (
        <div className="card">
          <h2>Personalized study plan</h2>
          <p>Focus next on:</p>
          {weakPlan.map((w) => (
            <p key={w.id}>
              {packFor(state)?.topics.find(topic => topic.id === w.id)?.label || topicLabel(w.id as TopicId)} ({w.acc}% accuracy)
            </p>
          ))}
          <Link className="btn btn-primary" href={`${site.practice}?mode=weak`}>
            Train weak areas
          </Link>
        </div>
      )}
      <div className="card">
        <h2>Topic accuracy</h2>
        {[...byTopic.entries()].map(([id, v]) => (
          <p key={id}>
            {packFor(state)?.topics.find(topic => topic.id === id)?.label || topicLabel(id as TopicId)}: {v.r + v.w ? Math.round((v.r / (v.r + v.w)) * 100) : 0}% ({v.w} missed)
          </p>
        ))}
      </div>
      <div className="row">
        <Link className="btn btn-primary" href={state ? site.practice : "/"}>Continue Practice</Link>
        <WrongAnswersLink className="btn btn-ghost" href={state ? site.mistakes : "/"} stateCode={state || "AZ"} />
        <Link className="btn btn-ghost" href={state ? site.study : "/"}>Study Guide</Link>
      </div>
    </div>
  );
}

function CheckoutStatus({ phase, lifetime, onRefresh }: { phase: CheckoutPhase; lifetime: boolean; onRefresh: () => void }) {
  if (phase !== "timeout") return <LoadingFeedback pending label="Confirming your upgrade…"
    detail={lifetime ? "Checking your Lifetime Pro access. No payment will be retried." : "Checking your Pro access. No payment will be retried."}
    onRetry={onRefresh} variant="panel" />;
  return (
    <div className="card">
      <p role="status">Confirmation is taking longer than usual.</p>
      <p>If Paddle sent a receipt, keep it and check your access again. <Link href={paths.contact}>Contact support</Link> if you need help.</p>
      <button className="btn btn-primary" type="button" onClick={onRefresh}>Check access again</button>
    </div>
  );
}
