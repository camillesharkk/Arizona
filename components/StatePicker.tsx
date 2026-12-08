"use client";

import { MemberCopy } from "@/components/MemberCopy";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { stateEntry } from "@/lib/state-entry";
import { MessageDialog } from "@/components/MessageDialog";
import {
  availableStates,
  prepStates,
  recommendStates,
  stateByCode,
  stateLabel,
  statesByName,
  type PrepState,
  type StateRecommendation,
} from "@/lib/states";

type Notice =
  | "denied"
  | "timeout"
  | "unsupported"
  | "failed"
  | "unlisted"
  | "outside"
  | null;

const noticeCopy: Record<Exclude<Notice, null>, string> = {
  denied: "Location permission was blocked. Choose a state below.",
  timeout: "Location lookup timed out. Choose a state below.",
  unsupported: "This browser can't share your location. Choose a state below.",
  failed: "We couldn't read that location. Choose a state below.",
  unlisted:
    "That location is in a state this site doesn't list yet. Choose a state below.",
  outside: "That location isn't in a listed U.S. state. Choose a state below.",
};

type CanadaExamChoice = { overviewHref: string; freeHref?: string };

export function StatePicker({
  indianaPreview = false,
  examMode = false,
  canadaExam,
}: {
  indianaPreview?: boolean;
  examMode?: boolean;
  canadaExam?: CanadaExamChoice;
}) {
  const states = useMemo(
    () =>
      statesByName(
        indianaPreview
          ? prepStates.map((state) =>
              state.code === "IN"
                ? {
                    ...state,
                    status: "available" as const,
                    homePath: "/indiana/",
                  }
                : state,
            )
          : prepStates,
      ),
    [indianaPreview],
  );
  const choices = useMemo(() => {
    const notary = (examMode ? availableStates(states) : states).map(state => {
      const entry = stateEntry(state);
      return {
        id: state.code, name: examMode ? state.name + " Notary" : state.name,
        value: examMode ? state.name + " Notary" : stateLabel(state),
        keywords: state.name, group: "US Notary Exams", comingSoon: state.status !== "available",
        ...entry,
        label: examMode ? (entry.hasFreePractice ? "Start free" : "Explore exam") : entry.label,
      };
    });
    return examMode && canadaExam ? [...notary, {
      id: "canada-drone-level-1-complex", name: "Canada Drone — Level 1 Complex",
      value: "Canada Drone — Level 1 Complex", keywords: "Canada Canadian drone level 1 complex RPAS pilot",
      group: "Canada Drone Exams", comingSoon: false,
      href: canadaExam.freeHref ?? canadaExam.overviewHref, label: canadaExam.freeHref ? "Start free" : "Explore exam",
      task: canadaExam.freeHref ? "Free Quick 10" : "Exam overview",
    }] : notary;
  }, [states, examMode, canadaExam]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<(typeof choices)[number] | null>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selectionHint, setSelectionHint] = useState(false);
  const [listHeight, setListHeight] = useState(320);
  const container = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const inputId = "state-selection";
  const [finding, setFinding] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [detected, setDetected] = useState<PrepState | null>(null);
  const [recommendation, setRecommendation] =
    useState<StateRecommendation | null>(null);
  const requestId = useRef(0);
  const filtered = useMemo(() => {
    const term = selected ? "" : query.trim().toLowerCase();
    if (!term) return choices;
    const exactCode = choices.find(choice => choice.id.toLowerCase() === term);
    if (exactCode) return [exactCode];
    if (!examMode) return choices.filter(choice => choice.keywords.toLowerCase().includes(term));
    const tokens = term.match(/[a-z0-9]+/g) ?? [];
    return choices.filter(choice => {
      const country = choice.group === "US Notary Exams" ? "US USA United States American" : "Canada Canadian";
      const searchable = [choice.name, choice.keywords, choice.group, country].join(" ").toLowerCase();
      return tokens.length > 0 && tokens.every(token => searchable.includes(token));
    });
  }, [query, selected, choices, examMode]);
  const examGroups = examMode ? ["US Notary Exams", "Canada Drone Exams"] : [];

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    function fitList() {
      const field = input.current;
      if (!field) return;
      const viewport = window.visualViewport;
      const viewportBottom =
        (viewport?.height || window.innerHeight) + (viewport?.offsetTop || 0);
      let available =
        viewportBottom - field.getBoundingClientRect().bottom - 12;
      if (window.innerWidth <= 600 && available < 120) {
        field.scrollIntoView({ block: "center", behavior: "instant" });
        available = viewportBottom - field.getBoundingClientRect().bottom - 12;
      }
      setListHeight(
        Math.max(96, Math.min(window.innerWidth <= 600 ? 260 : 320, available)),
      );
    }
    fitList();
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", fitList);
    window.visualViewport?.addEventListener("resize", fitList);
    window.visualViewport?.addEventListener("scroll", fitList);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", fitList);
      window.visualViewport?.removeEventListener("resize", fitList);
      window.visualViewport?.removeEventListener("scroll", fitList);
    };
  }, [open]);

  useEffect(() => {
    if (open && activeIndex >= 0) {
      document.getElementById(listId + "-" + filtered[activeIndex]?.id)?.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: "instant",
      });
    }
  }, [open, activeIndex, filtered, listId]);

  function selectChoice(choice: (typeof choices)[number]) {
    cancelLocate();
    setSelected(choice);
    setQuery(choice.value);
    setOpen(false);
    setSelectionHint(false);
  }

  function editQuery(value: string) {
    cancelLocate();
    setQuery(value);
    setSelected(null);
    setOpen(true);
    setActiveIndex(0);
    setSelectionHint(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((index) =>
        open
          ? Math.max(0, Math.min(filtered.length - 1, index + direction))
          : direction === 1
            ? 0
            : filtered.length - 1,
      );
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      if (filtered[activeIndex]) selectChoice(filtered[activeIndex]);
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  function start(event: FormEvent) {
    event.preventDefault();
    if (selected) {
      cancelLocate();
      window.location.assign(selected.href);
      return;
    }
    setSelectionHint(true);
    setOpen(true);
    setActiveIndex(filtered.length ? 0 : -1);
    input.current?.focus();
  }

  function cancelLocate() {
    requestId.current += 1;
    setFinding(false);
  }

  function locate() {
    if (finding) return;
    if (!navigator.geolocation) {
      setNotice("unsupported");
      return;
    }
    const id = ++requestId.current;
    setFinding(true);
    setNotice(null);
    setDetected(null);
    setRecommendation(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        void finishLocate(
          id,
          position.coords.latitude,
          position.coords.longitude,
        );
      },
      (error) => {
        if (id !== requestId.current) return;
        setFinding(false);
        setNotice(
          error.code === 1 ? "denied" : error.code === 3 ? "timeout" : "failed",
        );
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  }

  async function finishLocate(id: number, latitude: number, longitude: number) {
    try {
      const response = await fetch("/api/locate/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ latitude, longitude }),
      });
      if (id !== requestId.current) return;
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) {
        setNotice("failed");
        return;
      }
      if (data.match !== "us" || typeof data.code !== "string") {
        setNotice(data.match === "unlisted" ? "unlisted" : "outside");
        return;
      }
      const state = stateByCode(data.code, states);
      if (!state) {
        setNotice("unlisted");
        return;
      }
      const matchedChoice = choices.find(choice => choice.id === state.code && !choice.comingSoon);
      if (matchedChoice) {
        selectChoice(matchedChoice);
        return;
      }
      setDetected(state);
      setRecommendation(recommendStates(state));
    } catch {
      if (id === requestId.current) setNotice("failed");
    } finally {
      if (id === requestId.current) setFinding(false);
    }
  }

  function closeDialog() {
    setDetected(null);
    setRecommendation(null);
  }

  const hasPrimary = Boolean(recommendation?.primary.length);
  const pickerLabel = examMode ? "Choose your exam" : "Choose your state";
  const itemName = examMode ? "exam" : "state";
  const helpId = listId + "-help";

  function renderOption(choice: (typeof choices)[number], index: number) {
    return <li key={choice.id} role="presentation">
      <button
        id={listId + "-" + choice.id} type="button" role="option" tabIndex={-1}
        aria-selected={selected?.id === choice.id}
        className={index === activeIndex ? "is-active" : undefined}
        onPointerDown={(event) => event.preventDefault()}
        onClick={() => selectChoice(choice)}
      >
        <span>{choice.name}{choice.group === "US Notary Exams" && <> <span className="home-state-code">{choice.id}</span></>}</span>
        <small>{choice.task}</small>
      </button>
    </li>;
  }

  return (
    <>
      <form className="home-state-form" onSubmit={start} data-home-enter>
        <div className="home-state-combobox" ref={container}>
          <label className="home-state-label" htmlFor={inputId}>
            {pickerLabel}
          </label>
          <div className="home-state-field">
            <input
              ref={input}
              id={inputId}
              type="text"
              role="combobox"
              autoComplete="off"
              spellCheck={false}
              value={query}
              placeholder={examMode ? "Search exams" : "Search states"}
              aria-expanded={open}
              aria-haspopup="listbox"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={
                open && filtered[activeIndex]
                  ? listId + "-" + filtered[activeIndex].id
                  : undefined
              }
              aria-describedby={selectionHint ? helpId + " " + listId + "-hint" : helpId}
              onFocus={() => {
                setOpen(true);
                setActiveIndex(
                  selected
                    ? filtered.findIndex(
                        (choice) => choice.id === selected.id,
                      )
                    : 0,
                );
              }}
              onClick={() => setOpen(true)}
              onChange={(event) => editQuery(event.target.value)}
              onKeyDown={onKeyDown}
            />
            {query ? (
              <button
                className="home-state-clear"
                type="button"
                aria-label={"Clear " + itemName + " selection"}
                onClick={() => {
                  editQuery("");
                  input.current?.focus();
                }}
              >
                ×
              </button>
            ) : (
              <span className="home-state-chevron" aria-hidden="true">
                ⌄
              </span>
            )}
          </div>
          <ul
            className="home-state-list"
            id={listId}
            role="listbox"
            aria-label={examMode ? "Exams" : "States"}
            hidden={!open}
            style={{ maxHeight: listHeight }}
          >
            {examMode ? examGroups.map(group => {
              const options = filtered.flatMap((choice, index) => choice.group === group ? [renderOption(choice, index)] : []);
              return options.length > 0 && <li key={group} role="group" aria-label={group}>
                <span className="home-exam-group-label" aria-hidden="true">{group}</span>
                <ul className="home-exam-group-options" role="presentation">{options}</ul>
              </li>;
            }) : filtered.map(renderOption)}
            {!filtered.length ? (
              <li className="home-state-empty" role="presentation">
                {examMode ? "No matching exams found" : "No matching states found"}
              </li>
            ) : null}
          </ul>
          <span className="home-sr-only" role="status">
            {open ? filtered.length + (filtered.length === 1 ? " " + itemName : " " + itemName + "s") + " found" : ""}
          </span>
        </div>
        {selectionHint ? (
          <p id={listId + "-hint"} className="home-state-hint" role="status">
            {examMode ? "Choose an exam to continue" : "Select your state to continue"}
          </p>
        ) : null}
        {selected?.comingSoon ? (
          <p className="home-state-hint" role="status">
            Prep for {selected.name} is coming soon. View the current updates.
          </p>
        ) : null}
        <button className="home-primary" type="submit">
          {examMode ? selected?.label ?? "Start free" : (
            <MemberCopy member={selected?.label ?? "Start practice"}>{selected?.label ?? "Start free"}</MemberCopy>
          )}
          <span aria-hidden="true">→</span>
        </button>
        <p className="picker-help" id={helpId}>{examMode ? "Find your exam and explore its practice tools." : "Select a state to find its practice tools."}</p>
        <div className="home-location">
          <button type="button" onClick={locate} disabled={finding}>
            {finding ? "Finding your state…" : examMode ? "Find my US state" : "Use My Location"}
          </button>
        </div>
        {notice ? (
          <p className="home-state-hint" role="status">
            {noticeCopy[notice]}
          </p>
        ) : null}
      </form>
      {detected && recommendation ? (
        <MessageDialog
          title={`${stateLabel(detected)} Is Coming Soon`}
          onClose={closeDialog}
        >
          <p>
            {hasPrimary
              ? `We’re still building notary prep for ${stateLabel(detected)}. You can explore an available state below.`
              : `We’re still building notary prep for ${stateLabel(detected)}.`}
          </p>
          {hasPrimary ? (
            <div className="recommend-block">
              <h3>
                {recommendation.similar
                  ? "Explore States With a Similar Exam Format"
                  : "Explore an Available State"}
              </h3>
              <div className="recommend-actions">
                {recommendation.primary.map((state) => (
                  <a
                    key={state.code}
                    className="btn btn-primary"
                    href={state.homePath || "/"}
                  >
                    Explore {stateLabel(state)}
                  </a>
                ))}
              </div>
              {recommendation.others.length ? (
                <>
                  <h3>Other Available States</h3>
                  <div className="recommend-actions">
                    {recommendation.others.map((state) => (
                      <a
                        key={state.code}
                        className="btn btn-ghost"
                        href={state.homePath || "/"}
                      >
                        {stateLabel(state)}
                      </a>
                    ))}
                  </div>
                </>
              ) : null}
              <p className="notice">
                Notary laws and exam requirements vary by state. Use these
                materials to preview the learning experience.
              </p>
            </div>
          ) : null}
          <button
            className="btn btn-ghost message-dialog-close"
            type="button"
            onClick={closeDialog}
          >
            Keep Choosing a State
          </button>
        </MessageDialog>
      ) : null}
    </>
  );
}
