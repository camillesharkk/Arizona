"use client";

import { LearningUpgrade } from "@/components/LearningUpgrade";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Flashcard } from "@/lib/types";
import { getSource } from "@/data/sources";
import { loadProgress, saveProgress } from "@/lib/storage";
import { paths } from "@/lib/paths";
import { categoryLabel, StudyCardBody } from "@/components/StudyCardBody";

const FLASH_KEY = "az-flash-place";
const categoryOrder = ["identification", "appearance", "journal", "conflicts", "fees", "dates", "definitions", "acts"];

export function FlashcardsClient({ cards, pro, signedOut }: { cards: Flashcard[]; pro: boolean; signedOut: boolean }) {
  const storageKey = pro ? FLASH_KEY : FLASH_KEY + "-sample";
  const [cat, setCat] = useState("all");
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) || "");
      if (saved?.cat === "all" || cards.some(card => card.category === saved?.cat)) setCat(saved.cat);
      if (typeof saved?.index === "number") setI(saved.index);
    } catch {
      /* first visit */
    }
    const requested = new URLSearchParams(window.location.search).get("card");
    if (!requested) return;
    const at = cards.findIndex(card => card.id === requested);
    if (at >= 0) {
      setCat("all");
      setI(at);
      setFlipped(true);
    }
  }, [cards, storageKey]);

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ cat, index: i }));
    } catch {
      /* storage can be blocked */
    }
  }, [cat, i, storageKey]);

  const categories = ["all", ...categoryOrder.filter(category => cards.some(card => card.category === category))];
  const deck = useMemo(() => cat === "all" ? cards : cards.filter(card => card.category === cat), [cards, cat]);

  useEffect(() => {
    if (i >= deck.length) setI(0);
  }, [deck.length, i]);

  const card = deck[i];
  if (!deck.length) return <p>No cards in this set.</p>;
  if (finished || !card) {
    return (
      <div className="card">
        <h2>You finished this set.</h2>
        <p>{pro ? "Practice the related questions next, or read the study guide." : "You finished the free flashcard sample."}</p>
        {!pro ? <LearningUpgrade feature="study_cards" title="Flashcards" stateCode="AZ" signedOut={signedOut} /> : null}
        <div className="row">
          <Link className="btn btn-primary" href={paths.study}>
            Review the study guide
          </Link>
          <Link className="btn btn-ghost" href={`${paths.practice}#question-bank`}>
            Practice questions
          </Link>
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => {
              setFinished(false);
              move(0);
            }}
          >
            Review the cards again
          </button>
        </div>
      </div>
    );
  }
  const p = loadProgress();
  const known = p.knownCards.length;

  function move(next: number) {
    setI(next);
    setFlipped(false);
    if (!pro && deck[next]) {
      const url = new URL(window.location.href);
      url.searchParams.set("card", deck[next].id);
      window.history.replaceState(null, "", url);
    }
  }

  function pickCategory(next: string) {
    setCat(next);
    setI(0);
    setFlipped(false);
    setFinished(false);
  }

  return (
    <div className="flash-layout">
      {pro ? <>
      <nav className="flash-topics" aria-label="Topics">
        {categories.map((c) => (
          <button
            key={c}
            className={cat === c ? "on" : ""}
            type="button"
            onClick={() => pickCategory(c)}
          >
            {c === "all" ? "In order" : categoryLabel(c)}
          </button>
        ))}
      </nav>
      <label className="flash-select">
        Topic
        <select value={cat} onChange={(event) => pickCategory(event.target.value)}>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === "all" ? "In order" : categoryLabel(c)}
            </option>
          ))}
        </select>
      </label>
      </> : null}
      <div>
      <p className="notice">
        {pro ? "Mastered " + known + " · Review pile " + p.reviewCards.length + " · " : "Free sample · "}
        {Math.min(i + 1, deck.length)} of {deck.length} cards
      </p>
      <div
        className="card flash-card"
        data-study-card-id={card.id}
        onClick={(event) => {
          if (!(event.target as Element).closest("a, button, summary")) setFlipped(!flipped);
        }}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          setFlipped((open) => !open);
        }}
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
      >
        <div>
          <StudyCardBody
            card={{
              ...card,
              sourceLabel: getSource(card.source_id).reference,
              sourceUrl: getSource(card.source_id).url,
              practiceHref: card.topic ? paths.topic(card.topic) : undefined,
            }}
            flipped={flipped}
          />
        </div>
      </div>
      {pro ? <div className="row" style={{ marginTop: 14 }}>
        <button
          className="btn btn-sage"
          type="button"
          onClick={() => {
            const knownCards = [...new Set([...loadProgress().knownCards, card.id])];
            saveProgress({
              knownCards,
              reviewCards: loadProgress().reviewCards.filter((id) => id !== card.id),
            });
            setFlipped(false);
          }}
        >
          Know It
        </button>
        <button
          className="btn btn-ghost"
          type="button"
          onClick={() => {
            const reviewCards = [...new Set([...loadProgress().reviewCards, card.id])];
            saveProgress({ reviewCards });
            setFlipped(false);
          }}
        >
          Review Again
        </button>
      </div> : null}
      {!pro ? <LearningUpgrade feature="study_cards" title="Flashcards" stateCode="AZ" signedOut={signedOut} /> : null}
      <div className="home-exam-nav">
        <div className="row space">
          <button className="btn btn-ghost" type="button" disabled={i === 0} onClick={() => move(i - 1)}>
            Previous
          </button>
          <button className="btn btn-primary" type="button" onClick={() => {
            if (i + 1 >= deck.length) setFinished(true);
            else move(i + 1);
          }}>
            {i + 1 >= deck.length ? "Done studying" : "Next"}
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}
