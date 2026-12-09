"use client";

import { useEffect, useId, useRef, useState } from "react";

export type HomePracticeOption = { id: string; name: string; href: string };

export function HomeExamPicker({ states, canadaExams }: {
  states: HomePracticeOption[];
  canadaExams: HomePracticeOption[];
}) {
  const id = useId();
  const [ready, setReady] = useState(false);
  const [exam, setExam] = useState("");
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [level, setLevel] = useState("");
  const [opening, setOpening] = useState(false);
  const [retryHref, setRetryHref] = useState("");
  const timer = useRef<number | undefined>(undefined);
  const navigating = useRef(false);
  const search = query.trim().toLowerCase();
  const matches = states.filter(option => option.name.toLowerCase().includes(search));

  useEffect(() => {
    setReady(true);
    function restore(event: PageTransitionEvent) {
      if (!event.persisted) return;
      window.clearTimeout(timer.current);
      navigating.current = false;
      setOpening(false);
      setRetryHref("");
      setExam("");
      setQuery("");
      setState("");
      setLevel("");
    }
    window.addEventListener("pageshow", restore);
    return () => {
      window.clearTimeout(timer.current);
      window.removeEventListener("pageshow", restore);
    };
  }, []);

  function openPractice(href: string) {
    if (navigating.current) return;
    function showRetry() {
      window.clearTimeout(timer.current);
      navigating.current = false;
      setOpening(false);
      setRetryHref(href);
    }
    if (!navigator.onLine) {
      showRetry();
      return;
    }
    navigating.current = true;
    setRetryHref("");
    setOpening(true);
    timer.current = window.setTimeout(() => {
      // Cancel the pending document navigation before allowing another selection.
      window.stop();
      showRetry();
    }, 12000);
    try {
      window.location.assign(href);
    } catch {
      showRetry();
    }
  }

  return (
    <div className="editorial-exam-fields">
      <div className="editorial-exam-field">
        <label htmlFor={id + "-exam"}>Choose your exam</label>
        <select id={id + "-exam"} value={exam} disabled={!ready || opening} onChange={event => {
          const next = event.currentTarget.value;
          setExam(next);
          setQuery("");
          setState("");
          setLevel("");
          setRetryHref("");
          if (next === "canada" && canadaExams.length === 1) openPractice(canadaExams[0].href);
        }}>
          <option value="">Select an exam</option>
          {states.length > 0 && <option value="notary">US Notary Exams</option>}
          {canadaExams.length > 0 && <option value="canada">Canada Drone Exams</option>}
        </select>
      </div>
      {exam === "notary" && <>
        <div className="editorial-exam-field">
          <label htmlFor={id + "-state"}>Choose your state</label>
          <select id={id + "-state"} aria-describedby={id + "-hint"} value={state} disabled={opening || !matches.length} onChange={event => {
            const next = event.currentTarget.value;
            setState(next);
            setRetryHref("");
            const option = matches.find(item => item.id === next);
            if (option) openPractice(option.href);
          }}>
            <option value="">Select your state</option>
            {matches.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
          </select>
        </div>
        <div className="editorial-exam-field">
          <label htmlFor={id + "-search"}>Search states</label>
          <input id={id + "-search"} type="search" value={query} disabled={opening} onChange={event => {
            setQuery(event.currentTarget.value);
            setState("");
            setRetryHref("");
          }} />
        </div>
        <p id={id + "-hint"} className="editorial-exam-hint" role="status">
          {matches.length ? "Selecting a state opens its free Quick 10." : "No states match your search."}
        </p>
      </>}
      {exam === "canada" && canadaExams.length > 1 && <div className="editorial-exam-field">
        <label htmlFor={id + "-level"}>Choose your exam level</label>
        <select id={id + "-level"} value={level} disabled={opening} onChange={event => {
          const next = event.currentTarget.value;
          setLevel(next);
          setRetryHref("");
          const option = canadaExams.find(item => item.id === next);
          if (option) openPractice(option.href);
        }}>
          <option value="">Select a level</option>
          {canadaExams.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
        </select>
      </div>}
      <div role="status" className="editorial-exam-status">{opening && "Opening your practice…"}</div>
      {retryHref && <div className="row">
        <span role="alert">Could not open your practice.</span>
        <button type="button" className="btn btn-ghost" onClick={() => openPractice(retryHref)}>Try again</button>
      </div>}
    </div>
  );
}
