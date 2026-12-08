"use client";

import { useActionState, useEffect, useRef } from "react";
import type { PublicPracticeQuestion } from "@/lib/canada-drone-practice";
import { submitPractice } from "./actions";
import styles from "./practice.module.css";

export function PracticeForm({
  questions,
  practicePath,
}: {
  questions: PublicPracticeQuestion[];
  practicePath: string;
}) {
  const [result, submit, pending] = useActionState(submitPractice, null, practicePath);
  const responseHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (result) responseHeading.current?.focus();
  }, [result]);

  if (result?.status === "graded") {
    return (
      <section className={styles.stack} aria-labelledby="practice-result-heading" data-canada-drone-practice-result>
        <div className="card">
          <h2 id="practice-result-heading" ref={responseHeading} tabIndex={-1}>
            You scored {result.results.score} out of {questions.length}
          </h2>
          <p>Review each answer and its source below.</p>
          <form action={practicePath} method="get">
            <button type="submit" className="btn">Try again</button>
          </form>
        </div>
        {result.results.items.map((item, index) => {
          const question = questions[index]!;
          return (
            <article className={`card ${styles.explanation}`} key={item.id}>
              <p className={styles.topic}>{question.topic}</p>
              <h3>{index + 1}. {question.prompt}</h3>
              <p><strong>{item.correct === item.selected ? "Correct" : "Incorrect"}</strong></p>
              <h4>Rule or concept</h4>
              <p>{item.rule}</p>
              <h4>Why this answer fits</h4>
              <p>{item.reasoning}</p>
              <h4>Option feedback</h4>
              <ol type="A" className={styles.feedback}>
                {question.options.map((option, optionIndex) => (
                  <li key={option}>
                    <strong>{option}</strong>
                    {optionIndex === item.selected && <span> (Your answer)</span>}
                    {optionIndex === item.correct && <span> (Correct answer)</span>}
                    <p>{item.optionFeedback[optionIndex]}</p>
                  </li>
                ))}
              </ol>
              <h4>Official evidence</h4>
              <p>
                <a href={item.source.url}>{item.source.title}</a>
                {" · Checked "}
                <time dateTime={result.results.sourcesChecked}>{result.results.sourcesChecked}</time>
              </p>
            </article>
          );
        })}
      </section>
    );
  }

  return (
    <form action={submit} className={styles.stack} aria-labelledby="practice-form-heading" data-canada-drone-practice-form>
      <h2 id="practice-form-heading">Quick 10</h2>
      {result?.status === "invalid" && (
        <h3 ref={responseHeading} tabIndex={-1} role="alert">
          We could not score these answers. Choose one option for each question and submit again.
        </h3>
      )}
      {questions.map((question, index) => (
        <fieldset className={`card ${styles.question}`} key={question.id}>
          <legend>{index + 1}. {question.prompt}</legend>
          <p className={styles.topic}>{question.topic}</p>
          {question.options.map((option, optionIndex) => {
            const optionId = `${question.id}-${optionIndex}`;
            return (
              <label className={styles.option} key={option} htmlFor={optionId}>
                <input
                  type="radio"
                  name={question.id}
                  id={optionId}
                  value={optionIndex}
                  required={optionIndex === 0}
                />
                <span>{String.fromCharCode(65 + optionIndex)}. {option}</span>
              </label>
            );
          })}
        </fieldset>
      ))}
      <div>
        <button type="submit" className="btn btn-primary" disabled={pending} aria-busy={pending}>
          Submit answers
        </button>
        <p role="status">{pending ? "Scoring your answers…" : ""}</p>
      </div>
    </form>
  );
}
