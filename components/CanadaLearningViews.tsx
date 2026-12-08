"use client";

import Link from "next/link";
import { useState } from "react";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { latestCanadaAnswers, type CanadaLearning } from "@/lib/canada-learning";
import { setCanadaFavorite, useCanadaLearning } from "@/lib/canada-learning-client";
import { canadaDroneExam as exam } from "@/lib/learning-projects";

type Props =
  | { mode: "progress" | "daily"; modules: readonly { id: string; title: string }[] }
  | { mode: "wrong" | "favorites"; questions: readonly { id: string; prompt: string; domain: string }[] };

const attemptDate = new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeStyle: "short" });
const quick = exam.paths.practice + "?session=quick";

export function CanadaLearningViews(props: Props) {
  const { data, status, retry, owner } = useCanadaLearning();
  const [writeError, setWriteError] = useState(false);
  if (status === "loading") return <LoadingFeedback pending label="Loading your Canada study records…" detail="Checking this browser’s saved records." variant="panel" onRetry={retry} />;
  if (status === "error") return <section className="card">
    <p className="form-error" role="alert">Could not read or save your Canada study records on this browser.</p>
    <button className="btn btn-ghost" type="button" onClick={retry}>Try again</button>
  </section>;

  return <>
    <p className="notice">These Level 1 Complex records are saved in this browser. Signing in here brings your guest records into this account’s browser profile.</p>
    {props.mode === "progress" ? <Progress data={data} modules={props.modules} />
      : props.mode === "daily" ? <Daily data={data} modules={props.modules} />
      : "questions" in props ? <>
      {writeError && <p className="form-error" role="alert">Your change could not be saved. Try again.</p>}
      <Review questions={props.questions} data={data} favorites={props.mode === "favorites"} onSave={async (id, value) => {
        setWriteError(!(await setCanadaFavorite(id, value, owner)));
      }} />
    </> : null}
  </>;
}

function Progress({data, modules}: { data: CanadaLearning; modules: readonly { id: string; title: string }[] }) {
  const all = data.attempts.flatMap(attempt => attempt.items);
  const correct = all.filter(item => item.correct).length;
  return <div className="grid">
    <section className="card">
      <h2>Practice overview</h2>
      <p>{data.attempts.length} completed practice sets · {modules.filter(module => data.lessons[module.id]).length} of {modules.length} lessons marked read</p>
      {all.length ? <p>{correct} correct out of {all.length} answers ({Math.round(correct / all.length * 100)}%)</p> : <p>Complete a practice set to see your scores here.</p>}
      <Link className="btn btn-primary" href={quick}>Continue practice</Link>
    </section>
    <section className="card">
      <h2>Knowledge areas</h2>
      <ul>{modules.map(module => {
        const answers = all.filter(item => item.topic === module.id);
        return <li key={module.id}>{module.title}: {answers.length ? answers.filter(item => item.correct).length + " / " + answers.length + " correct" : "No attempts yet"}</li>;
      })}</ul>
    </section>
    {!!data.attempts.length && <section className="card">
      <h2>Practice history</h2>
      <ul>{data.attempts.map(attempt => <li key={attempt.id}>
        <time dateTime={new Date(attempt.finishedAt).toISOString()}>{attemptDate.format(attempt.finishedAt)}</time>
        {" · "}{attempt.items.filter(item => item.correct).length} / {attempt.items.length} correct
        {" · "}{Math.max(0, Math.round((attempt.finishedAt - attempt.startedAt) / 1000))} seconds
      </li>)}</ul>
    </section>}
  </div>;
}

function Daily({data, modules}: { data: CanadaLearning; modules: readonly { id: string; title: string }[] }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lesson = modules.find(item => !data.lessons[item.id]);
  const practiced = data.attempts.filter(item => item.finishedAt >= today.getTime()).length;
  const due = Object.values(data.cards).filter(card => card.dueAt <= Date.now()).length;
  const reviewed = Object.values(data.cards).filter(card => card.reviewedAt >= today.getTime()).length;
  const wrong = latestCanadaAnswers(data.attempts).filter(item => !item.correct).length;
  return <div className="grid grid-3">
    <section className="card">
      <h2>Read a lesson</h2>
      <p>{modules.filter(item => data.lessons[item.id]).length} of {modules.length} introductory lessons marked read.</p>
      <Link className="btn btn-ghost" href={lesson ? exam.paths.guide + lesson.id + "/" : exam.paths.guide}>{lesson ? "Continue reading" : "Revisit the guide"}</Link>
    </section>
    <section className="card">
      <h2>Practice today</h2>
      <p>{practiced} practice sets completed today.</p>
      <Link className="btn btn-primary" href={quick}>Start Quick 10</Link>
    </section>
    <section className="card">
      <h2>Review</h2>
      <p>{reviewed} cards reviewed today · {due} cards due · {wrong} questions missed on your latest attempts.</p>
      <div className="row"><Link href={exam.paths.cards + "?view=due"}>Review due cards</Link><Link href={exam.paths.review}>Wrong answers</Link></div>
    </section>
  </div>;
}

function Review({data, questions, favorites, onSave}: {
  data: CanadaLearning;
  questions: readonly { id: string; prompt: string; domain: string }[];
  favorites: boolean;
  onSave: (id: string, value: boolean) => void;
}) {
  const ids = new Set(favorites ? Object.keys(data.favorites).filter(id => data.favorites[id])
    : latestCanadaAnswers(data.attempts).filter(item => !item.correct).map(item => item.questionId));
  const rows = questions.filter(question => ids.has(question.id));
  return <>
    <nav className="row" aria-label="Review views">
      <Link aria-current={favorites ? undefined : "page"} href={exam.paths.review}>Wrong answers</Link>
      <Link aria-current={favorites ? "page" : undefined} href={exam.paths.review + "?view=favorites"}>Favorites</Link>
    </nav>
    {rows.length ? <div className="grid">{rows.map(question => <article className="card" key={question.id}>
      <h2>{question.prompt}</h2>
      <div className="row">
        <Link href={exam.paths.practice + "?topic=" + question.domain}>Find related practice</Link>
        <button type="button" className="btn btn-ghost" aria-pressed={!!data.favorites[question.id]} onClick={() => onSave(question.id, !data.favorites[question.id])}>
          {data.favorites[question.id] ? "Remove favorite" : "Save to favorites"}
        </button>
      </div>
    </article>)}</div> : <div className="card">
      <h2>{favorites ? "No favorites saved here yet" : "No missed questions to review here"}</h2>
      <p>{favorites ? "Save questions from a practice result to revisit them here." : "Missed questions will appear after you complete a practice set."}</p>
      <Link className="btn btn-primary" href={quick}>Try Quick 10</Link>
    </div>}
  </>;
}
