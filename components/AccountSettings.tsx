"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { LoadingFeedback, useWaitingPhase } from "@/components/LoadingFeedback";
import { ACCOUNT_PROFILE_CHANGED, fetchAccount, invalidateAccountRead, notifyAccountProfileChanged } from "@/lib/client-account";
import { READ_TIMEOUT_MS } from "@/lib/loading-policy";
import { EnglishForm } from "@/components/EnglishForm";
import { PERSONAL_USE_NOTICE } from "@/lib/pricing/copy";
import { paths } from "@/lib/paths";

const ProfilePhotoSettings = dynamic(() => import("./ProfilePhotoSettings").then(module => module.ProfilePhotoSettings));

type Device = {
  id: string;
  deviceLabel: string;
  lastSeenAt: string;
  current: boolean;
};

export function AccountSettings() {
  useEffect(() => {
    if (window.location.hash === "#study-settings") {
      window.location.replace(paths.studySettings + window.location.search);
    }
  }, []);

  const [daily, setDaily] = useState(false);
  const [weekly, setWeekly] = useState(false);
  const [exam, setExam] = useState(false);
  const [examDate, setExamDate] = useState("");
  const [name, setName] = useState("");
  const [currentPassword, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [prefMsg, setPrefMsg] = useState("");
  const [passMsg, setPassMsg] = useState("");
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [deviceMsg, setDeviceMsg] = useState("");
  const [deviceLoading, setDeviceLoading] = useState(false);
  const [deviceError, setDeviceError] = useState(false);
  const [account, setAccount] = useState<"loading" | "ready" | "guest" | "error">("loading");
  const [accountRevision, setAccountRevision] = useState(0);
  const [writing, setWriting] = useState<"profile" | "password" | "devices" | null>(null);
  const writeLock = useRef(false);
  const deviceRequest = useRef<AbortController>(null);
  const writePhase = useWaitingPhase(Boolean(writing));

  const loadDevices = useCallback(async () => {
    deviceRequest.current?.abort();
    const controller = new AbortController();
    deviceRequest.current = controller;
    setDeviceLoading(true);
    setDeviceError(false);
    try {
      const response = await fetch("/api/account/devices/", { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(READ_TIMEOUT_MS)]) });
      if (response.status === 401) { if (!controller.signal.aborted) setAccount("guest"); return; }
      if (!response.ok) throw new Error("Could not load devices");
      const data = await response.json();
      if (!Array.isArray(data.devices)) throw new Error("Invalid device response");
      if (!controller.signal.aborted) setDevices(data.devices);
    } catch {
      if (!controller.signal.aborted) setDeviceError(true);
    } finally {
      if (!controller.signal.aborted) setDeviceLoading(false);
    }
  }, []);

  const reloadAccount = useCallback(() => {
    deviceRequest.current?.abort();
    setDevices(null);
    setCurrent("");
    setPassword("");
    setAccount("loading");
    setAccountRevision(version => version + 1);
  }, []);

  useEffect(() => {
    const restore = (event: PageTransitionEvent) => { if (event.persisted) { invalidateAccountRead(); reloadAccount(); } };
    window.addEventListener("pageshow", restore);
    const refresh = () => { if (!writeLock.current) reloadAccount(); };
    window.addEventListener(ACCOUNT_PROFILE_CHANGED, refresh);
    return () => {
      window.removeEventListener("pageshow", restore);
      window.removeEventListener(ACCOUNT_PROFILE_CHANGED, refresh);
      deviceRequest.current?.abort();
    };
  }, [reloadAccount]);

  useEffect(() => {
    const controller = new AbortController();
    fetchAccount({ signal: controller.signal }).then(response => response.json()).then(data => {
      if (controller.signal.aborted) return;
      if (!data.user) { setAccount("guest"); return; }
      setDaily(Boolean(data.user.emailDaily));
      setWeekly(Boolean(data.user.emailWeekly));
      setExam(Boolean(data.user.emailExam));
      setExamDate(data.user.examDate || "");
      setName(data.user.name || "");
      setAccount("ready");
      void loadDevices();
    }).catch(() => { if (!controller.signal.aborted) setAccount("error"); });
    return () => controller.abort();
  }, [accountRevision, loadDevices]);

  async function submit(kind: "profile" | "password" | "devices", url: string, data: object, setMessage: (message: string) => void, success: string) {
    if (writeLock.current) return;
    writeLock.current = true;
    setWriting(kind);
    setMessage("");
    try {
      const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(READ_TIMEOUT_MS), body: JSON.stringify(data) });
      if (response.status === 401) { setAccount("guest"); return; }
      if (!response.ok) { setMessage("Could not save this change. Please try again."); return; }
      setMessage(success);
      if (kind === "profile") notifyAccountProfileChanged();
      else {
        if (kind === "password") { setCurrent(""); setPassword(""); }
        void loadDevices();
      }
    } catch {
      setMessage("Could not confirm this change. Check your account before trying again.");
      if (kind === "devices") void loadDevices();
    } finally {
      writeLock.current = false;
      setWriting(null);
    }
  }

  if (account === "loading") return <LoadingFeedback pending label="Checking your access…" detail="Checking your account before loading settings."
    variant="panel" onRetry={() => location.reload()} onBack={() => history.back()} />;
  if (account === "guest") return <div className="card"><p>Sign in to manage your account settings.</p>
    <Link className="btn btn-primary" href={paths.login + "?next=" + encodeURIComponent(paths.account)}>Sign in</Link></div>;
  if (account === "error") return <div className="card"><p className="form-error" role="alert">Could not load your account.</p>
    <button className="btn btn-ghost" type="button" onClick={reloadAccount}>Try again</button></div>;

  return (
    <>
    <LoadingFeedback pending={Boolean(writing)} label="Saving your account changes…" detail="Waiting for confirmation. Check the result before retrying." onBack={() => history.back()} />
    <div className="grid grid-2">
      <div className="grid" style={{ alignContent: "start" }}>
      <EnglishForm className="card" onSubmit={e => { e.preventDefault(); void submit("profile", "/api/account/", { name, emailDaily: daily, emailWeekly: weekly, emailExam: exam, examDate }, setPrefMsg, "Preferences saved"); }}>
        <h2>Profile</h2>
        <label className="field">
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </label>
        <h2>Study reminders</h2>
        <label><input type="checkbox" checked={daily} onChange={(e) => setDaily(e.target.checked)} /> Daily reminder</label>
        <label><input type="checkbox" checked={weekly} onChange={(e) => setWeekly(e.target.checked)} /> Weekly progress</label>
        <label><input type="checkbox" checked={exam} onChange={(e) => setExam(e.target.checked)} /> Exam reminder</label>
        <p className="notice">Turn these off anytime. Verification and password emails are not affected.</p>
        <h2>Exam date</h2>
        <label className="field">
          My exam date
          <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
        </label>
        <button className="btn btn-primary" type="submit" disabled={Boolean(writing)}>{writing === "profile" && writePhase !== "initial" ? "Saving…" : "Save"}</button>
        {prefMsg && <p className="notice">{prefMsg}</p>}
      </EnglishForm>
      <ProfilePhotoSettings />
      </div>
      <div className="grid">
        <EnglishForm className="card" onSubmit={e => { e.preventDefault(); void submit("password", "/api/auth/reset/", { currentPassword, password }, setPassMsg, "Password updated. Other devices have been signed out."); }}>
          <h2>Security</h2>
          <p className="lede" style={{ fontSize: "1rem" }}>Change password</p>
          <label className="field">Current<input type="password" value={currentPassword} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" /></label>
          <label className="field">New<input type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></label>
          <button className="btn btn-primary" type="submit" disabled={Boolean(writing)}>{writing === "password" && writePhase !== "initial" ? "Updating password…" : "Update password"}</button>
          {passMsg && <p className="notice">{passMsg}</p>}
        </EnglishForm>
        <section className="card">
          <h2>Devices</h2>
          {devices && <p>Active devices {devices.length}</p>}
          <LoadingFeedback pending={deviceLoading} label="Loading your devices…" detail="Checking which devices have active sessions." onRetry={loadDevices} />
          {deviceError && <p role="alert">Could not load your devices. <button className="btn btn-ghost" type="button" onClick={loadDevices}>Try again</button></p>}
          <p className="notice">{PERSONAL_USE_NOTICE}</p>
          {devices?.map((d) => (
            <div key={d.id} className="row" style={{ justifyContent: "space-between", marginTop: 8 }}>
              <p>
                <strong>{d.deviceLabel}</strong>
                {d.current ? " · This device" : ""}
                <br />
                <span className="notice">Last active: {new Date(d.lastSeenAt).toLocaleString("en-US")}</span>
              </p>
              {!d.current && (
                <button className="btn btn-ghost" type="button" disabled={Boolean(writing)} onClick={() => submit("devices", "/api/account/devices/", { action: "revoke", deviceId: d.id }, setDeviceMsg, "Device signed out.")}>
                  Sign out
                </button>
              )}
            </div>
          ))}
          <button className="btn btn-ghost" type="button" disabled={Boolean(writing) || !devices} onClick={() => submit("devices", "/api/account/devices/", { action: "sign-out-others" }, setDeviceMsg, "Other devices signed out.")} style={{ marginTop: 12 }}>
            Sign out of all other devices
          </button>
          {deviceMsg && <p className="notice">{deviceMsg}</p>}
        </section>
        <section className="card danger-zone">
          <h2>Danger zone</h2>
          <p>Permanently delete your account and learning data. This does not issue a refund.</p>
          <Link className="account-delete-link" href={paths.accountDelete}>
            Delete account
          </Link>
        </section>
      </div>
    </div>
    </>
  );
}
