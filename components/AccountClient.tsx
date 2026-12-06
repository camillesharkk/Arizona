"use client";

import { MemberCopy } from "@/components/MemberCopy";
import { useEffect, useState } from "react";
import Link from "next/link";
import { EnglishForm } from "@/components/EnglishForm";
import { resetAnalyticsUser } from "@/lib/analytics";
import { currentEmail, loginAccount, logout, registerAccount, subscribeAuth } from "@/lib/account";
import { loadProgress, subscribeProgress } from "@/lib/storage";

export function AccountClient() {
  const [email, setEmail] = useState<string | null>(null);
  const [mode, setMode] = useState<"register" | "login">("register");
  const [formEmail, setFormEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(loadProgress());

  useEffect(() => {
    setEmail(currentEmail());
    setProgress(loadProgress());
    const offAuth = subscribeAuth(() => {
      setEmail(currentEmail());
      setProgress(loadProgress());
    });
    const offProgress = subscribeProgress(() => setProgress(loadProgress()));
    return () => {
      offAuth();
      offProgress();
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const result = mode === "register" ? await registerAccount(formEmail, password) : await loginAccount(formEmail, password);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (mode === "register") {
      const { trackAnalyticsEvent } = await import("@/lib/analytics");
      trackAnalyticsEvent("sign_up", { plan: "free" });
    }
    setPassword("");
  }

  if (email) {
    return (
      <div className="grid grid-2">
        <section className="card">
          <p className="kicker"><MemberCopy member="Study account">Free account</MemberCopy></p>
          <h2>{email}</h2>
          <p>Scores and the wrong-answer list stay in this browser.</p>
          <div className="row">
            <Link className="btn btn-primary" href="/arizona/wrong-answers/">
              Open Wrong Answers
            </Link>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                logout();
                void resetAnalyticsUser();
                setEmail(null);
                setProgress(loadProgress());
              }}
            >
              Sign out
            </button>
          </div>
        </section>
        <section className="card">
          <h3>Saved progress</h3>
          <p>
            Last score: {progress.lastScore == null ? "—" : `${progress.lastScore}%`}
            {progress.lastMode ? ` · ${progress.lastMode}` : ""}
          </p>
          <p>Wrong answers: {progress.wrongIds.length}</p>
          <p>Flagged / favorites: {progress.flaggedIds.length}</p>
          <p>Answered: {progress.answeredIds.length}</p>
          <p>Resume question: {progress.lastQuestionId ?? "none yet"}</p>
          {progress.scores[0] && (
            <p className="notice">
              Latest attempt {progress.scores[0].score}% on {progress.scores[0].at.slice(0, 10)}
            </p>
          )}
          <Link className="btn btn-ghost card-action" href="/arizona-notary-practice-test/#question-bank">Continue last practice</Link>
        </section>
      </div>
    );
  }

  return (
    <div className="grid grid-2">
      <EnglishForm className="card" onSubmit={submit}>
        <div className="filter-row">
          <button className={`chip ${mode === "register" ? "on" : ""}`} type="button" onClick={() => setMode("register")}>
            <MemberCopy member="Create an account">Create Free Account</MemberCopy>
          </button>
          <button className={`chip ${mode === "login" ? "on" : ""}`} type="button" onClick={() => setMode("login")}>
            Sign in
          </button>
        </div>
        <label className="field">
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={formEmail}
            onChange={(e) => setFormEmail(e.target.value)}
          />
        </label>
        <label className="field">
          Password
          <input
            type="password"
            required
            minLength={8}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "Working…" : mode === "register" ? <MemberCopy member="Create an account">Create Free Account</MemberCopy> : "Sign in"}
        </button>
      </EnglishForm>
      <aside className="card">
        <h3><MemberCopy member="What your account keeps">What a free account keeps</MemberCopy></h3>
        <ul>
          <li>Exam scores and last mode</li>
          <li>Wrong-answer notebook</li>
          <li>Flagged favorites</li>
          <li>Continue from the last question</li>
        </ul>
        <p>You can keep practicing without an account. Create one when you want that progress named and easier to reopen.</p>
      </aside>
    </div>
  );
}
