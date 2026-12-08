"use client";

import Link from "next/link";
import { useCanadaLearning } from "@/lib/canada-learning-client";
import { canadaDroneExam as exam } from "@/lib/learning-projects";
import styles from "./practice.module.css";

type Topic = { id: string; title: string; questions: string[] };

export function PracticeMenu({ count, topics }: { count: number; topics: Topic[] }) {
  const { data, status, retry } = useCanadaLearning();
  const completed = new Set(data.attempts.flatMap((attempt) => attempt.items.map((item) => item.questionId)));
  const missed = new Map<string, boolean>();
  const attempts = [...data.attempts].sort((a, b) => a.finishedAt - b.finishedAt);
  for (const attempt of attempts) {
    for (const item of attempt.items) missed.set(item.questionId, !item.correct);
  }
  const targets = topics.filter((topic) => topic.questions.some((id) => missed.get(id)));

  return (
    <div className="grid study-flow">
      <div className={"grid " + styles.grid}>
        <section className="card" aria-labelledby="quick-practice">
          <h2 id="quick-practice">Quick 10</h2>
          <p>{count} free, untimed questions with explanations.</p>
          <Link className="btn btn-primary" href={exam.paths.practice + "?session=quick"}>Open Quick 10</Link>
        </section>
        <section className="card" aria-labelledby="mock-practice">
          <h2 id="mock-practice">Mock Exam</h2>
          <p>See the official format and the practice questions released so far.</p>
          <Link className="btn btn-ghost" href={exam.paths.home + "mock-exam/"}>View Mock Exam</Link>
        </section>
      </div>
      <section className="card" aria-labelledby="weak-areas">
        <h2 id="weak-areas">Weak Areas</h2>
        {status === "ready" ? (
          targets.length > 0 ? (
            <>
              <p>Revisit topics with a recent missed answer. Each suggestion is based on your latest answer to the question.</p>
              <ul>
                {targets.map((topic) => <li key={topic.id}><Link href={exam.paths.practice + "?topic=" + topic.id}>{topic.title}</Link></li>)}
              </ul>
            </>
          ) : <p>Topics appear here after a missed answer in a scored set.</p>
        ) : status === "error" ? (
          <p>Saved practice is unavailable. <button className="btn btn-ghost" type="button" onClick={retry}>Retry</button></p>
        ) : <p role="status">Checking this browser for saved practice…</p>}
      </section>
      <section className="grid study-flow" id="topic-practice" aria-labelledby="topics-heading">
        <h2 id="topics-heading">Topic Practice</h2>
        <div className={"grid " + styles.grid}>
          {topics.map(({ id, title, questions }) => (
            <article className="card" key={id}>
              <h3>{title}</h3>
              <p>{questions.length === 0 ? "Questions are awaiting release." : (
                <>
                  {questions.length} {questions.length === 1 ? "free question" : "free questions"}
                  {status === "ready" && " · " + questions.filter((question) => completed.has(question)).length + " completed"}
                </>
              )}</p>
              {questions.length > 0 ? (
                <Link className="btn btn-ghost" href={exam.paths.practice + "?topic=" + id}>Open practice<span className={styles.visuallyHidden}> for {title}</span></Link>
              ) : <Link className="btn btn-ghost" href={exam.paths.guide + id + "/"}>Read the lesson</Link>}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
