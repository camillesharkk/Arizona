"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AUTH_EVENT } from "@/lib/account";
import { factTextLimit, personalFactLimit, type FactChanges, type FactsByChapter, type SavedFacts } from "@/lib/study-guide-facts";
import type { StateCode } from "@/lib/types";
import styles from "./GuideKeyFacts.module.css";

type Book = { owner: string | null; chapters: FactsByChapter };
type GuideContext = {
  book: Book | null;
  failed: boolean;
  reload: () => void;
  save: (chapter: string, revision: string | null, changes: FactChanges) => Promise<void>;
};

const FactsContext = createContext<GuideContext | null>(null);
const saveFailure = "Could not save your facts. Your edits are still open. Try again.";

function localChapters(key: string): FactsByChapter {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key) ?? "{}");
    if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw as FactsByChapter;
  } catch {
    // The editor reports a save error if browser storage is unavailable.
  }
  return {};
}

export function GuideFactsProvider({ stateCode, children }: { stateCode: StateCode | null; children: ReactNode }) {
  const [book, setBook] = useState<Book | null>(null);
  const [failed, setFailed] = useState(false);
  const [request, setRequest] = useState(0);
  const endpoint = stateCode ? "/api/study-guide/facts/?state=" + stateCode : null;
  const localKey = "notary-study-guide-facts:" + stateCode;
  const reload = () => setRequest(value => value + 1);

  useEffect(() => {
    if (!endpoint) return;
    const controller = new AbortController();
    fetch(endpoint, { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Facts unavailable");
        const next: Book = await response.json();
        if (controller.signal.aborted) return;
        setBook(next.owner ? next : { owner: null, chapters: localChapters(localKey) });
        setFailed(false);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [endpoint, localKey, request]);

  useEffect(() => {
    if (!endpoint) return;
    const authChanged = () => {
      setBook(null);
      setRequest(value => value + 1);
    };
    const storageChanged = (event: StorageEvent) => {
      if (event.key === localKey || event.key === null) {
        setBook(current => current?.owner === null ? { ...current, chapters: localChapters(localKey) } : current);
      }
      if (event.key === "az-notary-session") authChanged();
    };
    window.addEventListener(AUTH_EVENT, authChanged);
    window.addEventListener("storage", storageChanged);
    const pageRestored = (event: PageTransitionEvent) => { if (event.persisted) authChanged(); };
    window.addEventListener("pageshow", pageRestored);
    return () => {
      window.removeEventListener(AUTH_EVENT, authChanged);
      window.removeEventListener("storage", storageChanged);
      window.removeEventListener("pageshow", pageRestored);
    };
  }, [endpoint, localKey]);

  async function save(chapter: string, revision: string | null, changes: FactChanges) {
    if (!book || !endpoint) throw new Error(saveFailure);
    let saved: SavedFacts;
    if (book.owner) {
      const response = await fetch(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner: book.owner, chapter, revision, ...changes }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) reload();
        throw new Error(result.error || saveFailure);
      }
      saved = result;
    } else {
      const chapters = localChapters(localKey);
      if ((chapters[chapter]?.revision ?? null) !== revision) {
        setBook({ owner: null, chapters });
        throw new Error("These facts changed in another tab. Cancel and reopen the editor to see the latest version.");
      }
      saved = { ...changes, revision: crypto.randomUUID() };
      try {
        localStorage.setItem(localKey, JSON.stringify({ ...chapters, [chapter]: saved }));
      } catch {
        throw new Error("Browser storage is unavailable. Your edits are still open.");
      }
    }
    setBook(current => current?.owner === book.owner
      ? { ...current, chapters: { ...current.chapters, [chapter]: saved } }
      : current);
  }

  return <FactsContext.Provider value={{ book, failed, reload, save }}>{children}</FactsContext.Provider>;
}

type FactProps = { chapter: string; title: string; facts: string[] };
type Draft = { revision: string | null; defaults: string[]; added: { id: string; text: string }[] };

export function GuideKeyFacts(props: FactProps) {
  const context = useContext(FactsContext)!;
  return <FactEditor key={context.book?.owner ?? "guest"} {...props} context={context} />;
}

function FactEditor({ chapter, title, facts, context: { book, failed, reload, save } }: FactProps & { context: GuideContext }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const inputToFocus = useRef<string | null>(null);
  const restoreFocus = useRef(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const saved = book?.chapters[chapter];
  const edits = new Map(saved?.edits.map(({ original, text }) => [original, text]));

  useEffect(() => {
    if (inputToFocus.current) {
      document.getElementById(inputToFocus.current)?.focus();
      inputToFocus.current = null;
    }
    if (!draft && restoreFocus.current) {
      trigger.current?.focus();
      restoreFocus.current = false;
    }
  }, [draft]);

  function addFact() {
    if (!draft) return;
    const key = crypto.randomUUID();
    inputToFocus.current = id + key;
    setDraft({ ...draft, added: [...draft.added, { id: key, text: "" }] });
  }

  function openEditor() {
    const added = (saved?.added ?? []).map(text => ({ id: crypto.randomUUID(), text }));
    if (!facts.length && !added.length) added.push({ id: crypto.randomUUID(), text: "" });
    inputToFocus.current = facts.length ? id + "-default-0" : id + added[0].id;
    setStatus("");
    setDraft({ revision: saved?.revision ?? null, defaults: facts.map(fact => edits.get(fact) ?? fact), added });
  }

  function closeEditor() {
    setError("");
    restoreFocus.current = true;
    setDraft(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || busy) return;
    const blank = Array.from(event.currentTarget.querySelectorAll("textarea")).find(input => !input.value.trim());
    if (blank) {
      setError("Enter a fact or remove the empty personal fact.");
      blank.focus();
      return;
    }
    setError("");
    setBusy(true);
    try {
      await save(chapter, draft.revision, {
        edits: draft.defaults.flatMap((value, index) => value.trim() === facts[index]
          ? [] : [{ original: facts[index], text: value.trim() }]),
        added: draft.added.map(item => item.text.trim()),
      });
      closeEditor();
      setStatus(book?.owner ? "Key facts saved to your account." : "Key facts saved in this browser.");
    } catch (failure) {
      setError(failure instanceof Error && failure.message ? failure.message : saveFailure);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label={"Key facts — " + title} className={styles.facts}>
      <div className="row space">
        <h3>Key facts</h3>
        {!draft && book ? <button ref={trigger} type="button" className="btn btn-ghost" onClick={openEditor}>Edit key facts</button> : null}
        {!book && failed ? <button type="button" className="btn btn-ghost" onClick={reload}>Retry loading personal facts</button> : null}
      </div>
      {draft && book ? (
        <form aria-label={"Edit key facts — " + title} onSubmit={submit} aria-busy={busy}>
          <fieldset disabled={busy} className={styles.fields}>
            <legend className="visually-hidden">Key facts for {title}</legend>
            <p className="notice">{book.owner ? "Saved privately to your account." : "Saved in this browser."} All fact fields are required.</p>
            {draft.defaults.map((value, index) => {
              const field = id + "-default-" + index;
              return <div key={field} className={styles.field}>
                <div className="field">
                  <label htmlFor={field}>Guide fact {index + 1}</label>
                  <textarea id={field} rows={2} required maxLength={factTextLimit} value={value}
                    onChange={event => {
                      const next = [...draft.defaults];
                      next[index] = event.target.value;
                      setDraft({ ...draft, defaults: next });
                    }} />
                </div>
                {value !== facts[index] ? <button className="btn btn-ghost" type="button"
                  onClick={() => {
                    const next = [...draft.defaults];
                    next[index] = facts[index];
                    inputToFocus.current = field;
                    setDraft({ ...draft, defaults: next });
                  }}>Restore guide fact {index + 1}</button> : null}
              </div>;
            })}
            {draft.added.map((item, index) => (
              <div key={item.id} className={styles.field}>
                <div className="field">
                  <label htmlFor={id + item.id}>Personal fact {index + 1}</label>
                  <textarea id={id + item.id} rows={2} required maxLength={factTextLimit} value={item.text}
                    onChange={event => {
                      setDraft({ ...draft, added: draft.added.map((row, position) => position === index ? { ...row, text: event.target.value } : row) });
                    }} />
                </div>
                <button type="button" className="btn btn-ghost" onClick={() => {
                  inputToFocus.current = id + "-add";
                  setDraft({ ...draft, added: draft.added.filter(row => row.id !== item.id) });
                }}>Remove personal fact {index + 1}</button>
              </div>
            ))}
            {error ? <p className="form-error" role="alert">{error}</p> : null}
            <div className="row">
              <button id={id + "-add"} type="button" className="btn btn-ghost" disabled={draft.added.length >= personalFactLimit} onClick={addFact}>Add a fact</button>
              <button type="submit" className="btn btn-primary">{busy ? "Saving…" : "Save key facts"}</button>
              <button type="button" className="btn btn-ghost" onClick={closeEditor}>Cancel</button>
            </div>
          </fieldset>
        </form>
      ) : (
        <div className="grid grid-3">
          {facts.map((fact, index) => <div className="stat" key={index}>
            <span>{edits.get(fact) ?? fact}</span>
            {edits.has(fact) ? <>
              <small>Personal wording</small>
              <details><summary>Show guide wording</summary><p>{fact}</p></details>
            </> : null}
          </div>)}
          {saved?.added.map((fact, index) => <div className="stat" key={"personal-" + index}>
            <span>{fact}</span><small>Personal fact</small>
          </div>)}
        </div>
      )}
      <div role="status" className={status ? "notice" : undefined}>{status}</div>
    </section>
  );
}
