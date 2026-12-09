"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export type HomePracticeOption = { id: string; name: string; href: string };

export function HomeExamPicker({ states, canadaExams }: {
  states: HomePracticeOption[];
  canadaExams: HomePracticeOption[];
}) {
  const id = useId();
  const [ready, setReady] = useState(false);
  const [exam, setExam] = useState("");
  const [query, setQuery] = useState("");
  const [stateListOpen, setStateListOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [level, setLevel] = useState("");
  const [opening, setOpening] = useState(false);
  const [retryHref, setRetryHref] = useState("");
  const timer = useRef<number | undefined>(undefined);
  const navigating = useRef(false);
  const search = query.trim().toLowerCase();
  const matches = states.filter(option => option.name.toLowerCase().includes(search) || option.id.toLowerCase() === search);
  const activeState = stateListOpen ? matches[activeIndex] : undefined;
  const listId = id + "-states";
  const activeId = activeState ? listId + "-" + activeState.id : undefined;

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  function closeStates() {
    setStateListOpen(false);
    setActiveIndex(-1);
  }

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
      closeStates();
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

  function selectState(option: HomePracticeOption) {
    setQuery(option.name);
    closeStates();
    openPractice(option.href);
  }

  function handleStateKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && stateListOpen) {
      event.preventDefault();
      closeStates();
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setStateListOpen(true);
      const last = matches.length - 1;
      const next = event.key === "ArrowDown"
        ? Math.min(activeIndex + 1, last)
        : activeIndex < 0 ? last : Math.max(activeIndex - 1, 0);
      setActiveIndex(next);
    }
    if (event.key === "Enter" && activeState) {
      event.preventDefault();
      selectState(activeState);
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
          closeStates();
          setLevel("");
          setRetryHref("");
          if (next === "canada" && canadaExams.length === 1) openPractice(canadaExams[0].href);
        }}>
          <option value="">Select an exam</option>
          {states.length > 0 && <option value="notary">US Notary Exams</option>}
          {canadaExams.length > 0 && <option value="canada">Canada Drone Exams</option>}
        </select>
      </div>
      {exam === "notary" && <div className="editorial-exam-field">
        <label htmlFor={id + "-state"}>Choose your state</label>
        <div className="editorial-state-input">
          <input
            id={id + "-state"}
            type="text"
            role="combobox"
            autoComplete="off"
            spellCheck={false}
            placeholder="Search or select your state"
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded={stateListOpen && matches.length > 0}
            aria-activedescendant={activeId}
            aria-describedby={id + "-hint"}
            value={query}
            disabled={opening}
            onFocus={() => setStateListOpen(true)}
            onClick={() => setStateListOpen(true)}
            onBlur={closeStates}
            onChange={event => {
              setQuery(event.currentTarget.value);
              setActiveIndex(-1);
              setStateListOpen(true);
              setRetryHref("");
            }}
            onKeyDown={handleStateKeys}
          />
        </div>
        <ul id={listId} className="editorial-state-options" role="listbox" aria-label="States" hidden={!stateListOpen || !matches.length}>
          {matches.map(option => (
            <li key={option.id} role="presentation">
              <button
                id={listId + "-" + option.id}
                type="button"
                role="option"
                aria-selected={activeState === option}
                tabIndex={-1}
                onPointerDown={event => event.preventDefault()}
                onClick={() => selectState(option)}
              >{option.name}</button>
            </li>
          ))}
        </ul>
        <p id={id + "-hint"} className="editorial-exam-hint" role="status">
          {stateListOpen && !matches.length ? "No states match your search." : "Selecting a state opens its free Quick 10."}
        </p>
      </div>}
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
