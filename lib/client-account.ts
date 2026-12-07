"use client";

import { READ_TIMEOUT_MS } from "./loading-policy";

let inflight: Promise<Response> | undefined;
let readVersion = 0;
export const ACCOUNT_SESSION_STORAGE_KEY = "np-account-session-change";
export const ACCOUNT_PROFILE_CHANGED = "account-profile-changed";

/** Share simultaneous reads only. A later read always rechecks the server session. */
export async function fetchAccount(options: RequestInit = {}) {
  options.signal?.throwIfAborted();
  const version = readVersion;
  if (!inflight) {
    const request = fetch("/api/auth/me/", { cache: "no-store", signal: AbortSignal.timeout(READ_TIMEOUT_MS) });
    inflight = request;
    void request.finally(() => { if (inflight === request) inflight = undefined; }).catch(() => undefined);
  }
  const response = await inflight;
  options.signal?.throwIfAborted();
  if (version !== readVersion) throw new DOMException("Account changed", "AbortError");
  if (!response.ok) throw new Error("Account could not be checked. Please try again.");
  return response.clone();
}

export function invalidateAccountRead() {
  readVersion += 1;
  inflight = undefined;
}

export function notifyAccountSessionChanged() {
  invalidateAccountRead();
  try { localStorage.setItem(ACCOUNT_SESSION_STORAGE_KEY, crypto.randomUUID()); } catch { /* Private storage may be disabled. */ }
}

export function notifyAccountProfileChanged() {
  invalidateAccountRead();
  window.dispatchEvent(new Event(ACCOUNT_PROFILE_CHANGED));
}
