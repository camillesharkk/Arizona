"use client";

import { useEffect, useId, useState } from "react";
import { AnswerSource } from "@/components/AnswerSource";
import { ExplanationBody } from "@/components/ExplanationBody";
import { LearningUpgrade } from "@/components/LearningUpgrade";
import { StudyCardBody, type StudyCardView } from "@/components/StudyCardBody";
import type { DailySampleQuestion } from "@/lib/daily-study-sample";
import type { StateCode } from "@/lib/types";

type Choice = DailySampleQuestion["correct_option"];
type SampleProgress = { studied?: boolean; choice?: Choice };

export function DailyStudySample({ stateCode, card, question, signedOut }: {
  stateCode: StateCode;
  signedOut: boolean;
  card?: StudyCardView;
  question?: DailySampleQuestion;
}) {
  const panelId = useId();
  const choices = question ? ([[ "A", question.option_a ], [ "B", question.option_b ],
    [ "C", question.option_c ], [ "D", question.option_d ]] as const).filter(([, option]) => Boolean(option)) : [];
  const key = ["daily-study-sample", stateCode, card?.id, question?.question_id, question?.version].join(":");
  const [progress, setProgress] = useState<SampleProgress>({});
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    try {
      const previous = JSON.parse(localStorage.getItem(key) || "{}");
      setFlipped(previous?.studied === true);
      setProgress({
        studied: previous?.studied === true,
        choice: ["A", "B", "C", "D"].includes(previous?.choice) ? previous.choice : undefined,
      });
    } catch {
      // The sample still works when device storage is unavailable.
    }
  }, [key]);

  function save(change: SampleProgress) {
    const next = { ...progress, ...change };
    setProgress(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Device storage is optional. */ }
  }

  const finished = Boolean(card || question) && (!card || progress.studied) && (!question || progress.choice);
  return (
    <div data-daily-study-sample>
      <p className="kicker">Sample</p>
      <p className="lede">Try a fixed Daily Study task. Your sample progress stays on this device. Pro and Lifetime Pro unlock your full daily plan and scheduled reviews.</p>
      <LearningUpgrade feature="daily_study" stateCode={stateCode} signedOut={signedOut} sampleHref={"#" + panelId} />
      <div className="daily-grid" id={panelId}>
        {card ? <section className="card daily-practice-card">
          <h2>Sample study card</h2>
          <div id={panelId + "-card"} className="study-face">
            <StudyCardBody card={card} flipped={flipped} />
          </div>
          <div className="row">
            <button className="btn btn-ghost" type="button" aria-expanded={flipped} aria-controls={panelId + "-card"}
              onClick={() => setFlipped(value => !value)}>{flipped ? "Show prompt" : "Show answer"}</button>
            {flipped || progress.studied ? (
              <button className="btn btn-primary" type="button" aria-disabled={Boolean(progress.studied)}
                onClick={() => { if (!progress.studied) save({ studied: true }); }}>
                {progress.studied ? "Card studied" : "Mark studied"}
              </button>
            ) : null}
          </div>
        </section> : null}
        {question ? <section className="card">
          <h2>Sample review question</h2>
          <p className="quiz-stem">{question.question_text}</p>
          <div className="q-options" role="group" aria-label="Answer choices">
            {choices.map(([letter, text]) => {
              const correct = Boolean(progress.choice && letter === question.correct_option);
              const selected = progress.choice === letter;
              return (
                <button type="button" key={letter} className={`q-option${correct ? " correct" : selected ? " wrong" : ""}`}
                  aria-pressed={selected} aria-disabled={Boolean(progress.choice)}
                  onClick={() => { if (!progress.choice) save({ choice: letter }); }}>
                  <span className="q-option-inner">
                    <strong>{letter}.</strong> {text}
                    {correct ? <span className="q-option-tag">Correct answer</span>
                      : selected ? <span className="q-option-tag q-option-tag-wrong">Your answer</span> : null}
                  </span>
                </button>
              );
            })}
          </div>
          <div role="status">{progress.choice ? <p>{progress.choice === question.correct_option ? "Correct." : `Correct answer: ${question.correct_option}.`}</p> : null}</div>
          {progress.choice ? <>
            <ExplanationBody explanation={question.explanation} />
            <h3>Why the other choices are incorrect</h3>
            <ul className="answer-option-notes">
              {choices.filter(([letter]) => letter !== question.correct_option && question.option_feedback[letter])
                .map(([letter]) => <li key={letter}><strong>{letter}.</strong> {question.option_feedback[letter]}</li>)}
            </ul>
            <AnswerSource question={question} />
          </> : null}
        </section> : null}
      </div>
      <div role="status">{finished ? <p className="notice">Sample complete.</p> : null}</div>
    </div>
  );
}
