"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { paths } from "@/lib/paths";
import { parseReviewDraft, reviewDraftKey, serializeReviewDraft } from "@/lib/website-review-draft";
import { validateReview, type ReviewDraftFields, type ReviewErrors } from "@/lib/website-review-model";
import type { OwnWebsiteReview } from "@/lib/website-reviews-store";
import styles from "./reviews.module.css";

export type ReviewFormProps = {
  own: OwnWebsiteReview | null;
  owner: string | null;
  transfer: string | null;
  states: { code: string; name: string }[];
  available: boolean;
  returnTo: string;
  closeTo: string;
};

const initial = (own: OwnWebsiteReview | null): ReviewDraftFields => ({
  nickname: own?.nickname ?? "", rating: own?.rating ?? 0, text: own?.text ?? "",
  state: own?.state ?? "", city: own?.city ?? "", includeAvatar: own?.includeAvatar ?? false, consent: false,
});
const storageKey = (owner: string | null) => `${reviewDraftKey}:${owner ?? "guest"}`;
const analytics = (event: string) => void import("@/lib/analytics").then(({ trackAnalyticsEvent }) => trackAnalyticsEvent(event)).catch(() => {});
type WriteResponse = { error?: string; fields?: ReviewErrors; code?: string; newlyPublished?: boolean; hidden?: boolean };

export default function ReviewForm({ own, owner, transfer, states, available, returnTo, closeTo }: ReviewFormProps) {
  const router = useRouter();
  const [fields, setFields] = useState(() => initial(own));
  const [errors, setErrors] = useState<ReviewErrors>({});
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [ready, setReady] = useState(false);
  const request = useRef<string | null>(null);
  const pending = useRef(false);
  const initialized = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const ownId = own?.id ?? null;

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    try {
      const key = storageKey(owner);
      const raw = sessionStorage.getItem(key);
      const previous = parseReviewDraft(raw, owner, ownId, null);
      const guest = owner && transfer ? parseReviewDraft(sessionStorage.getItem(storageKey(null)), owner, ownId, transfer) : null;
      const restored = guest ?? previous;
      if (restored) {
        setFields(restored);
        request.current = restored.requestId ?? null;
        setStatus("Draft restored. Review it before submitting.");
        if (guest) {
          sessionStorage.setItem(key, serializeReviewDraft(guest, { owner, target: ownId, transfer: null, requestId: guest.requestId }));
          sessionStorage.removeItem(storageKey(null));
        }
      } else if (raw) sessionStorage.removeItem(key);
    } catch {
      // Draft storage can be disabled. The form still works without it.
    }
    if (transfer) {
      const url = new URL(window.location.href);
      url.searchParams.delete("resume");
      router.replace(url.pathname + url.search + url.hash, { scroll: false });
    }
    setReady(true);
    analytics("review_form_open");
  }, [ownId, owner, router, transfer]);

  function storeDraft(value: ReviewDraftFields, ticket: string | null = null) {
    try {
      const key = storageKey(owner);
      sessionStorage.setItem(key, serializeReviewDraft(value, { owner, target: ownId, transfer: ticket, requestId: request.current ?? undefined }));
      return true;
    } catch {
      return false;
    }
  }

  function clearDraft() {
    try { sessionStorage.removeItem(storageKey(owner)); } catch {}
    request.current = null;
  }

  function change<K extends keyof ReviewDraftFields>(key: K, value: ReviewDraftFields[K]) {
    const next = { ...fields, [key]: value };
    setFields(next);
    if (errors[key]) setErrors((old) => ({ ...old, [key]: undefined }));
    storeDraft(next);
  }

  function showErrors(next: ReviewErrors) {
    setErrors(next);
    const key = Object.keys(next).find((field) => field !== "id");
    if (key) requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(`[name="${key}"]`)?.focus());
  }

  function signIn() {
    const ticket = owner ? null : window.crypto.randomUUID();
    if (!storeDraft(fields, ticket)) {
      setError("This browser could not save your draft. Keep this tab open and sign in in a new tab.");
      return;
    }
    const url = new URL(returnTo, window.location.origin);
    if (ticket) url.searchParams.set("resume", ticket);
    window.location.assign(`${paths.login}?next=${encodeURIComponent(url.pathname + url.search + url.hash)}`);
  }

  async function send(method: "POST" | "PATCH" | "DELETE", payload: object) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setStatus("");
    setError("");
    setErrors({});
    try {
      const response = await fetch("/api/reviews/", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json().catch(() => ({})) as WriteResponse;
      if (!response.ok) {
        if (response.status === 401) setNeedsLogin(true);
        if (data.fields) showErrors(data.fields);
        if (data.code === "REVIEW_EXISTS") router.refresh();
        setError(data.error ?? "The review could not be saved. Try again.");
        if (method !== "DELETE") analytics("review_submit_failed");
        return;
      }
      clearDraft();
      setConfirmDelete(false);
      if (method === "DELETE") {
        setFields(initial(null));
        setStatus("Your review was deleted.");
      } else {
        setFields((old) => ({ ...old, consent: false }));
        setStatus(data.hidden ? "Your changes were saved. The review is hidden." : method === "POST" ? "Your review was published." : "Your review was updated.");
        if (data.newlyPublished) analytics("review_submit_success");
      }
      router.refresh();
    } catch {
      setError("The connection failed. Your draft is still here. Try again when you’re connected.");
      if (method !== "DELETE") analytics("review_submit_failed");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || busy || !available) return;
    if (!owner || needsLogin) {
      signIn();
      return;
    }
    const id = ownId ?? (request.current ??= window.crypto.randomUUID());
    const payload = { ...fields, id };
    const checked = validateReview(payload);
    if (checked.errors) {
      showErrors(checked.errors);
      setStatus("");
      setError(checked.errors.id ?? "Check the marked fields.");
      return;
    }
    storeDraft(fields);
    void send(ownId ? "PATCH" : "POST", payload);
  }

  function abandon() {
    clearDraft();
    router.replace(closeTo);
  }

  const invalid = (field: keyof ReviewDraftFields) => ({
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? `review-error-${field}` : undefined,
  });
  const feedback = (field: keyof ReviewDraftFields) => errors[field]
    ? <span className={styles.error} id={`review-error-${field}`}>{errors[field]}</span> : null;

  return (
    <form ref={form} onSubmit={submit} className={styles.form} noValidate aria-busy={busy}>
      {own?.hidden && <p>This review is hidden. You can edit or delete it.</p>}
      {!owner && <p>Your draft stays in this tab. Sign in to publish it.</p>}
      {!available && <p role="status">Publishing is temporarily unavailable. You can still save a draft in this tab.</p>}
      <fieldset className={styles.fields} disabled={!ready || busy}>
        <div className={styles.field}>
          <label htmlFor="review-nickname">Public nickname</label>
          <input id="review-nickname" name="nickname" value={fields.nickname} onChange={(event) => change("nickname", event.target.value)}
            required maxLength={64} autoComplete="off" {...invalid("nickname")} />
          {feedback("nickname")}
        </div>
        <fieldset className={styles.rating}>
          <legend>Rating</legend>
          <div className={styles.ratingOptions}>
            {[1, 2, 3, 4, 5].map((rating) => (
              <label key={rating} className={styles.ratingOption}>
                <input type="radio" name="rating" value={rating} checked={fields.rating === rating}
                  onChange={() => change("rating", rating)} required {...invalid("rating")} />
                <span>{rating} <span aria-hidden="true">★</span><span className={styles.srOnly}>{rating === 1 ? " star" : " stars"}</span></span>
              </label>
            ))}
          </div>
          {feedback("rating")}
        </fieldset>
        <div className={styles.field}>
          <label htmlFor="review-text">Review</label>
          <textarea id="review-text" name="text" rows={5} required maxLength={3000} value={fields.text}
            onChange={(event) => change("text", event.target.value)} {...invalid("text")}
            aria-describedby={errors.text ? "review-length review-error-text" : "review-length"} />
          <span className={styles.meta} id="review-length">20–1,500 characters</span>
          {feedback("text")}
        </div>
        <div className={styles.formColumns}>
          <div className={styles.field}>
            <label htmlFor="review-state">Study state (optional)</label>
            <select id="review-state" name="state" value={fields.state} onChange={(event) => change("state", event.target.value)} {...invalid("state")}>
              <option value="">Select a state</option>
              {states.map((state) => <option key={state.code} value={state.code}>{state.name}</option>)}
            </select>
            {feedback("state")}
          </div>
          <div className={styles.field}>
            <label htmlFor="review-city">City (optional)</label>
            <input id="review-city" name="city" value={fields.city} onChange={(event) => change("city", event.target.value)}
              maxLength={160} autoComplete="off" {...invalid("city")} />
            {feedback("city")}
          </div>
        </div>
        {owner && (
          <div className={styles.photoChoice}>
            <label className={styles.check}>
              <input type="checkbox" name="includeAvatar" checked={fields.includeAvatar}
                onChange={(event) => change("includeAvatar", event.target.checked)} />
              <span>Show my profile photo on this review</span>
            </label>
            <a href={`${paths.account}#profile-photo`} target="_blank" rel="noopener noreferrer">Manage profile photo (opens in a new tab)</a>
          </div>
        )}
        {(!owner || needsLogin) ? null : (
          <div>
            <label className={styles.check}>
              <input type="checkbox" name="consent" required checked={fields.consent}
                onChange={(event) => change("consent", event.target.checked)} {...invalid("consent")} />
              <span>I agree to share my nickname, rating, review, and any location or photo I choose to include.</span>
            </label>
            {feedback("consent")}
          </div>
        )}
      </fieldset>
      <div className={styles.formActions}>
        <button className={`btn btn-primary ${styles.action}`} type="submit" disabled={!ready || busy || !available}>
          {busy ? "Saving…" : !owner || needsLogin ? "Sign in to publish" : own ? "Save changes" : "Publish review"}
        </button>
        <button className={`btn btn-ghost ${styles.action}`} type="button" onClick={abandon} disabled={!ready || busy}>Discard draft</button>
        {own && !confirmDelete && (
          <button className={`btn btn-ghost ${styles.action}`} type="button" onClick={() => setConfirmDelete(true)} disabled={busy}>Delete review</button>
        )}
      </div>
      {confirmDelete && own && (
        <div className={styles.deleteConfirm}>
          <p>Delete this review from public display?</p>
          <div className={styles.formActions}>
            <button className={`btn btn-ghost ${styles.action}`} type="button" disabled={busy} onClick={() => setConfirmDelete(false)}>Keep review</button>
            <button className={`btn ${styles.deleteButton} ${styles.action}`} type="button" disabled={busy}
              onClick={() => void send("DELETE", { id: own.id })}>Confirm delete</button>
          </div>
        </div>
      )}
      <p className={styles.status} role="status">{status}</p>
      <p className={`${styles.status} ${styles.error}`} role="alert">{error}</p>
    </form>
  );
}
