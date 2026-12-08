"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { droneModules, droneSources } from "@/data/canada-drone-content";
import { canadaStudyCards, type CanadaStudyCard } from "@/data/canada-drone-study-cards";
import { recordCanadaCard, useCanadaLearning } from "@/lib/canada-learning-client";
import styles from "./study-card-review.module.css";

const dateFormat = new Intl.DateTimeFormat("en-CA", { dateStyle: "medium" });

export function StudyCardReview({ initialTopic, initialView, guidePath }: { initialTopic: string; initialView: string; guidePath: string }) {
  const { data, status, retry } = useCanadaLearning();
  const [topic, setTopic] = useState(initialTopic);
  const [view, setView] = useState(initialView);
  const [savingId, setSavingId] = useState("");
  const [message, setMessage] = useState("");
  const cardsView = useRef<HTMLSelectElement>(null);
  const id = useId();
  const now = Date.now();

  const eligibleCards = canadaStudyCards.filter(card => topic === "all" || card.moduleId === topic);
  const dueCount = eligibleCards.filter(card => data.cards[card.id]?.dueAt <= now).length;
  const shownCards = eligibleCards.filter(card => {
    if (view === "reviewed") return Boolean(data.cards[card.id]);
    if (view === "due") return data.cards[card.id]?.dueAt <= now;
    return true;
  });

  async function rate(card: CanadaStudyCard, mastered: boolean) {
    if (savingId || status !== "ready") return;
    const activeCard = document.getElementById(card.id);
    if (view === "due" && activeCard?.contains(document.activeElement)) cardsView.current?.focus();
    setSavingId(card.id);
    setMessage("");
    const saved = await recordCanadaCard(card.id, mastered);
    setSavingId("");
    setMessage(saved ? "Rating saved on this browser." : "Could not save your rating. Try again.");
  }

  return <>
    <search className={`row ${styles.filters}`} aria-label="Filter study cards">
      <div className="field">
        <label htmlFor={`${id}-topic`}>Topic</label>
        <select id={`${id}-topic`} value={topic} onChange={event => { setTopic(event.target.value); setMessage(""); }}>
          <option value="all">All topics</option>
          {droneModules.map(module => <option key={module.id} value={module.id}>{module.title}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor={`${id}-view`}>Cards to show</label>
        <select ref={cardsView} id={`${id}-view`} value={view} onChange={event => { setView(event.target.value); setMessage(""); }}>
          <option value="all">All cards</option>
          <option value="due" disabled={status !== "ready"}>Due for review</option>
          <option value="reviewed" disabled={status !== "ready"}>Previously reviewed</option>
        </select>
      </div>
    </search>
    {status === "error" && <p>Saved reviews are unavailable. <button className="btn btn-ghost" type="button" onClick={retry}>Retry</button></p>}
    <p role="status">
      {status === "ready"
        ? `${shownCards.length} shown · ${dueCount} due in this topic selection`
        : status === "loading" ? "Loading saved reviews…" : `${eligibleCards.length} study cards in this topic selection`}
      {message && <> · {message}</>}
    </p>
    {(view === "all" || status === "ready") && <div className="grid grid-2">
      {shownCards.map(card => {
        const source = droneSources.find(item => item.id === card.sourceId);
        const module = droneModules.find(item => item.id === card.moduleId);
        const review = status === "ready" ? data.cards[card.id] : undefined;
        const ratingDisabled = status !== "ready" || Boolean(savingId);
        return <details className="card" id={card.id} key={card.id}>
          <summary className={styles.prompt}>{card.question}</summary>
          <p>{card.answer}</p>
          {source && <p><a href={source.url}>{source.title}</a> · {card.reference} · Checked <time dateTime={source.checkedAt}>{source.checkedAt}</time></p>}
          {module && <p><Link href={guidePath + module.id + "/"}>Study guide · {module.title}</Link></p>}
          {review && <p>
            {review.mastered ? "Remembered" : "Marked for practice"} · {review.dueAt <= now ? "Due for review" : <>Next review <time dateTime={new Date(review.dueAt).toISOString()}>{dateFormat.format(review.dueAt)}</time></>}
          </p>}
          <div className="row" role="group" aria-label="Rate your recall">
            <button className="btn btn-ghost" type="button" aria-disabled={ratingDisabled} onClick={() => void rate(card, false)}>Review again</button>
            <button className="btn btn-primary" type="button" aria-disabled={ratingDisabled} onClick={() => void rate(card, true)}>I remembered</button>
            {savingId === card.id && <span>Saving…</span>}
          </div>
        </details>;
      })}
    </div>}
    {status === "ready" && shownCards.length === 0 && <p>{view === "due" ? "No cards in this selection are due. Switch to All cards to learn a card now." : "You haven’t reviewed any cards in this selection yet."}</p>}
  </>;
}
