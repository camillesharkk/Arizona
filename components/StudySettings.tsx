"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { READ_TIMEOUT_MS } from "@/lib/loading-policy";
import { LearningUpgrade } from "@/components/LearningUpgrade";
import { paths } from "@/lib/paths";
import { packNavigationFor } from "@/lib/prep-navigation";
import { caPaths } from "@/lib/ca-site";
import { hiPaths } from "@/lib/hi-site";
import { useSearchParams } from "next/navigation";
import { useResolvedState, useSavedState } from "@/components/SavedState";
import { parseStateCookie } from '@/lib/site-state';

type Settings = {
  mode: "recommended" | "custom";
  targetDate: string;
  weekdays: number[];
  newCards: number | null;
  newQuestions: number | null;
  reviewTarget: number | null;
  timeZone: string;
};

type Payload = {
  stateCode?: string;
  settings: Settings;
  recommended: { newCards: number; newQuestions: number; reviews: number };
  projectedDate: string | null;
  projectReason: string | null;
  introduced: number;
  reviewed: number;
  total: number;
  reason: string | null;
};

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function StudySettings() {
  const zone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Phoenix", []);
  const [payload, setPayload] = useState<Payload | null>(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);

  const savedState = useResolvedState(useSavedState());
  const requested = useSearchParams().get("state");
  const state = parseStateCookie(requested) ?? savedState ?? 'AZ';

  const site = packNavigationFor(state)?.paths ?? (state === "CA" ? caPaths : state === "HI" ? hiPaths : paths);
  const [readVersion, setReadVersion] = useState(0);
  const [loadStatus, setLoadStatus] = useState<"loading" | "ready" | "signed-out" | "pro-required" | "error">("loading");

  useEffect(() => {
    const controller = new AbortController();
    setPayload(null);
    setLoadStatus("loading");
    fetch(`/api/study-settings/?timeZone=${encodeURIComponent(zone)}&state=${state}`, {
      cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(READ_TIMEOUT_MS)]),
    })
      .then(async (response) => {
        if (response.status === 401) {
          if (!controller.signal.aborted) setLoadStatus("signed-out");
          return;
        }
        if (response.status === 402) {
          if (!controller.signal.aborted) setLoadStatus("pro-required");
          return;
        }
        if (!response.ok) throw new Error("Could not load study settings.");
        const data = await response.json();
        if (!controller.signal.aborted) {
          setPayload({ ...data, stateCode: state });
          setLoadStatus("ready");
        }
      })
      .catch(() => { if (!controller.signal.aborted) setLoadStatus("error"); });
    return () => controller.abort();
  }, [zone, state, readVersion]);

  if (loadStatus === "pro-required" || loadStatus === "signed-out") {
    return <LearningUpgrade feature="study_settings" stateCode={state} signedOut={loadStatus === "signed-out"}
      returnTo={paths.studySettings + "?state=" + state} sampleHref={site.daily} />;
  }
  if (!payload || payload.stateCode !== state) {
    return <div className="card">{loadStatus === "error" ? <>
      <p className="form-error" role="alert">Could not load your study settings.</p>
      <button className="btn btn-primary" type="button" onClick={() => setReadVersion(version => version + 1)}>Try again</button>
    </> : <LoadingFeedback key={readVersion} pending label="Checking your access…" detail="Loading your personal study settings."
      onRetry={() => setReadVersion(version => version + 1)} onBack={() => location.assign(site.daily)} />}</div>;
  }
  const settings = payload.settings;

  async function save(next: Partial<Settings> & { restore?: boolean }) {
    if (saveLock.current) return;
    saveLock.current = true;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/study-settings/?state=" + state, {
        method: "POST", headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(READ_TIMEOUT_MS),
        body: JSON.stringify({ ...settings, ...next, timeZone: next.timeZone || settings.timeZone || zone }),
      });
      if (response.status === 402) { setLoadStatus("pro-required"); return; }
      if (response.status === 401) { setPayload(null); setLoadStatus("signed-out"); return; }
      const data = await response.json();
      if (!response.ok || !data.settings) { setMessage(data.error || "Could not save your settings."); return; }
      setPayload({ ...data, stateCode: state });
      setMessage("Saved");
    } catch {
      setMessage("Could not confirm the save. Reload your settings to check before making another change.");
      setReadVersion(version => version + 1);
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  function toggleDay(day: number) {
    const weekdays = settings.weekdays.includes(day) ? settings.weekdays.filter((item) => item !== day) : [...settings.weekdays, day];
    save({ weekdays });
  }

  return (
    <section id="study-settings" className="card">
      <Link className="btn btn-ghost card-action" href={site.daily}>Back to Daily Study</Link>
      <h2>Your study plan</h2>
      <p>{payload.introduced} cards introduced · {payload.reviewed} reviews finished.</p>
      <p className="notice">
        Recommended today: {payload.recommended.newCards} new cards, {payload.recommended.newQuestions} new questions, {payload.recommended.reviews} reviews.
        {payload.projectedDate ? ` Estimated finish ${payload.projectedDate}.` : ""}
      </p>
      {payload.reason ? <p className="notice">{payload.reason}</p> : null}
      {payload.projectReason ? <p className="notice">{payload.projectReason}</p> : null}
      <fieldset disabled={saving} className="study-settings-fields">
      <div className="row">
        <button className={`chip ${settings.mode === "recommended" ? "on" : ""}`} type="button" aria-pressed={settings.mode === "recommended"} onClick={() => save({ mode: "recommended" })}>Recommended</button>
        <button className={`chip ${settings.mode === "custom" ? "on" : ""}`} type="button" aria-pressed={settings.mode === "custom"} onClick={() => save({ mode: "custom", newCards: settings.newCards ?? payload.recommended.newCards, newQuestions: settings.newQuestions ?? payload.recommended.newQuestions, reviewTarget: settings.reviewTarget ?? payload.recommended.reviews })}>Custom</button>
      </div>
      <label className="field">Target date
        <input type="date" value={settings.targetDate} onChange={(event) => save({ targetDate: event.target.value })} />
      </label>
      <div className="row">
        {DAYS.map((label, index) => (
          <button key={label} className={`chip ${settings.weekdays.includes(index) ? "on" : ""}`} type="button" aria-pressed={settings.weekdays.includes(index)} onClick={() => toggleDay(index)}>{label}</button>
        ))}
      </div>
      {settings.mode === "custom" ? (
        <div className="row">
          <label className="field">New cards<input type="number" min={0} key={settings.newCards} defaultValue={settings.newCards ?? 0} onBlur={(event) => { if (event.target.validity.valid && Number(event.target.value) !== (settings.newCards ?? 0)) void save({ newCards: Number(event.target.value) }); }} /></label>
          <label className="field">New questions<input type="number" min={0} key={settings.newQuestions} defaultValue={settings.newQuestions ?? 0} onBlur={(event) => { if (event.target.validity.valid && Number(event.target.value) !== (settings.newQuestions ?? 0)) void save({ newQuestions: Number(event.target.value) }); }} /></label>
          <label className="field">Review goal<input type="number" min={0} key={settings.reviewTarget} defaultValue={settings.reviewTarget ?? 0} onBlur={(event) => { if (event.target.validity.valid && Number(event.target.value) !== (settings.reviewTarget ?? 0)) void save({ reviewTarget: Number(event.target.value) }); }} /></label>
        </div>
      ) : null}
      <label className="field">Time zone
        <input key={settings.timeZone} defaultValue={settings.timeZone} onBlur={(event) => { if (event.target.value !== settings.timeZone) void save({ timeZone: event.target.value }); }} />
      </label>
      <button className="btn btn-ghost" type="button" onClick={() => save({ restore: true })}>Restore recommended amounts</button>
      </fieldset>
      <LoadingFeedback pending={saving} label="Saving your settings…" detail="Waiting for the server to confirm your changes." onBack={() => location.assign(site.daily)} />
      <p className="notice" role="status">{message}</p>
    </section>
  );
}
