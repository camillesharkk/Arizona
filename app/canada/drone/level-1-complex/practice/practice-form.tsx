"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { MessageDialog } from "@/components/MessageDialog";
import { BookmarkIcon, ExamNav, FlagIcon, QuestionJump } from "@/components/QuizChrome";
import { canadaLearningOwner, recordCanadaAttempt, setCanadaFavorite, useCanadaLearning } from "@/lib/canada-learning-client";
import type { PracticeFeedback, PublicPracticeQuestion } from "@/lib/canada-drone-practice";
import { canadaDroneExam as exam } from "@/lib/learning-projects";
import { checkPracticeQuestion, submitPractice, type PracticeScore } from "./actions";
import styles from "./practice.module.css";

type Questions = {
  questions: PublicPracticeQuestion[];
  domain?: string;
  sessionPath: string;
};

type Sitting = {
  id: string;
  startedAt: number;
  index: number;
  answers: Record<string, number>;
  flagged: string[];
  feedback: Record<string, PracticeFeedback>;
  completed?: { results: PracticeScore; finishedAt: number };
};

function newSitting(): Sitting {
  return { id: crypto.randomUUID(), startedAt: Date.now(), index: 0, answers: {}, flagged: [], feedback: {} };
}

function writeSitting(key: string, value: Sitting) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function readSitting(key: string, length: number): Sitting {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "null") as Sitting | null;
    if (stored && typeof stored.id === "string" && Number.isFinite(stored.startedAt) && Number.isInteger(stored.index)
      && stored.index >= 0 && stored.index < length && Array.isArray(stored.flagged) && stored.answers && stored.feedback) {
      return stored;
    }
  } catch {
    // A malformed draft can be replaced with a fresh one.
  }
  return newSitting();
}

export function PracticeForm(props: Questions & { sourceChecked: string; topicTitles: Record<string, string> }) {
  const { status, owner, retry } = useCanadaLearning();
  const [continueWithoutSaving, setContinueWithoutSaving] = useState(false);
  const fingerprint = props.questions.map(({ id }) => id).join(",");
  const key = ["reka", exam.id, "draft", exam.contentVersion, owner, props.domain ?? "quick", fingerprint].join(":");

  if (continueWithoutSaving) return <SequentialPractice key="unsaved" {...props} />;
  return (
    <div data-canada-practice-interactive>
      <noscript><style>{"[data-canada-practice-interactive]{display:none}"}</style></noscript>
      {status === "error" ? (
        <div className="card">
          <p role="status">Your saved draft is unavailable.</p>
          <div className={"row " + styles.actions}>
            <button type="button" className="btn btn-ghost" onClick={retry}>Retry</button>
            <button type="button" className="btn btn-primary" onClick={() => setContinueWithoutSaving(true)}>Practise without saving</button>
          </div>
        </div>
      ) : owner && status === "ready" ? (
        <SequentialPractice key={key} {...props} storage={{ key, owner }} />
      ) : <p role="status">Checking for a saved draft…</p>}
    </div>
  );
}
function SequentialPractice({
  questions, domain, sourceChecked, topicTitles, storage,
}: Questions & { sourceChecked: string; topicTitles: Record<string, string>; storage?: { key: string; owner: string } }) {
  const [sitting, setSitting] = useState(() => storage ? readSitting(storage.key, questions.length) : newSitting());
  const [storageError, setStorageError] = useState(false);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(false);
  const [pending, setPending] = useState<"checking" | "scoring" | null>(null);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const feedbackHeading = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(true);
  const question = questions[sitting.index]!;
  const answer = sitting.answers[question.id];
  const feedback = sitting.feedback[question.id];
  const count = questions.filter(({ id }) => Number.isInteger(sitting.answers[id])).length;
  const flagged = sitting.flagged.includes(question.id);

  function update(next: Sitting) {
    setSitting(next);
    if (storage) setStorageError(!writeSitting(storage.key, next));
  }

  useEffect(() => {
    if (moveFocus.current) questionHeading.current?.focus();
    moveFocus.current = false;
  }, [sitting.index, sitting.completed]);

  useEffect(() => {
    if (sitting.completed) resultHeading.current?.focus();
  }, [sitting.completed]);

  useEffect(() => {
    if (feedback) feedbackHeading.current?.focus();
  }, [feedback]);

  function jump(index: number) {
    if (index === sitting.index) return;
    setError("");
    moveFocus.current = true;
    update({ ...sitting, index });
  }

  async function reveal() {
    if (pending || !Number.isInteger(answer)) return;
    setError("");
    setPending("checking");
    try {
      const checked = await checkPracticeQuestion(domain, question.id, answer);
      if (!checked) throw new Error();
      update({ ...sitting, feedback: { ...sitting.feedback, [question.id]: checked } });
    } catch {
      setError("Could not check this answer. Try again.");
    } finally {
      setPending(null);
    }
  }

  async function submit() {
    if (pending) return;
    setError("");
    setPending("scoring");
    try {
      const formData = new FormData();
      for (const { id } of questions) formData.set(id, String(sitting.answers[id]));
      const response = await submitPractice(domain, null, formData);
      if (response.status !== "graded") {
        setError("These answers could not be scored. Check each answer, then submit again.");
        return;
      }
      const { results, finishedAt } = response;
      update({ ...sitting, completed: { results, finishedAt } });
    } catch {
      setError("Could not submit your answers. Your selections are still here. Try submitting again.");
    } finally {
      setPending(null);
    }
  }

  if (sitting.completed) return (
    <ScoredPractice
      questions={questions}
      completed={sitting.completed}
      attemptId={sitting.id}
      startedAt={sitting.startedAt}
      owner={storage?.owner}
      heading={resultHeading}
      topicTitles={topicTitles}
      onRestart={() => { moveFocus.current = true; update(newSitting()); }}
    />
  );

  return (
    <section className={"grid " + styles.stack} aria-labelledby="current-practice-heading" data-canada-drone-practice-form>
      <h2 id="current-practice-heading" ref={questionHeading} tabIndex={-1}>
        Question {sitting.index + 1} of {questions.length}
      </h2>
      <label className={styles.progress}>
        {count} of {questions.length} answered
        <progress value={count} max={questions.length} />
      </label>
      <div className="card">
        <AnswerOptions
          question={question}
          answer={answer}
          disabled={Boolean(pending || feedback)}
          onAnswer={(selected) => update({ ...sitting, answers: { ...sitting.answers, [question.id]: selected } })}
        />
        <div className={"row " + styles.actions}>
          <button
            className="btn btn-ghost"
            type="button"
            disabled={Boolean(pending)}
            aria-pressed={flagged}
            onClick={() => update({
              ...sitting,
              flagged: flagged ? sitting.flagged.filter((id) => id !== question.id) : [...sitting.flagged, question.id],
            })}
          >
            <FlagIcon /> Flag for review
          </button>
          {domain && !feedback && (
            <button className="btn btn-ghost" type="button" disabled={Boolean(pending) || answer === undefined} onClick={reveal}>
              Check answer
            </button>
          )}
        </div>
      </div>
      {feedback && <Explanation question={question} item={feedback} checked={sourceChecked} heading={feedbackHeading} />}
      <ExamNav
        prevDisabled={sitting.index === 0 || Boolean(pending)}
        nextDisabled={Boolean(pending)}
        onPrev={() => jump(sitting.index - 1)}
        onNext={() => sitting.index + 1 === questions.length ? setDialog(true) : jump(sitting.index + 1)}
        previousLabel="Previous question"
        nextLabel={sitting.index + 1 === questions.length ? "Review submission" : "Next question"}
        progress={String(sitting.index + 1) + " / " + questions.length}
        submit={sitting.index + 1 === questions.length}
      />
      <QuestionJump ids={questions.map(({ id }) => id)} index={sitting.index} flagged={sitting.flagged} onJump={jump} disabled={Boolean(pending)} />
      {(pending || storageError || error) && (
        <div>
          {pending && <p role="status">{pending === "scoring" ? "Scoring your answers…" : "Checking your answer…"}</p>}
          {storageError && <p role="status">This browser could not save the draft.</p>}
          {error && <p role="alert">{error}</p>}
        </div>
      )}
      {dialog && (
        <MessageDialog
          title="Review your submission"
          className={styles.confirm}
          onClose={(action) => {
            setDialog(false);
            if (action === "submit") void submit();
            if (action === "missing") jump(questions.findIndex(({ id }) => !Number.isInteger(sitting.answers[id])));
          }}
        >
          {count !== questions.length ? (
            <>
              <p>Answer the remaining {questions.length - count} {questions.length - count === 1 ? "question" : "questions"} to submit the set.</p>
              <form className={"row " + styles.actions} method="dialog">
                <button type="submit" value="missing" className="btn btn-primary" data-dialog-autofocus>Go to unanswered question</button>
              </form>
            </>
          ) : (
            <>
              <p>Submit all {count} answers to see your score and review each explanation.</p>
              <form className={"row " + styles.actions} method="dialog">
                <button type="submit" value="back" className="btn btn-ghost" data-dialog-autofocus>Keep practising</button>
                <button type="submit" value="submit" className="btn btn-primary">Submit answers</button>
              </form>
            </>
          )}
        </MessageDialog>
      )}
      <Link href={exam.paths.practice + "#topic-practice"}>Browse practice topics</Link>
    </section>
  );
}

function AnswerOptions({
  question, answer, disabled, onAnswer,
}: {
  question: PublicPracticeQuestion;
  answer?: number;
  disabled?: boolean;
  onAnswer?: (answer: number) => void;
}) {
  return (
    <fieldset className={styles.question} disabled={disabled}>
      <legend>{question.prompt}</legend>
      <p className={styles.topic}>{question.topic}</p>
      {question.options.map((option, optionIndex) => {
        const id = question.id + "-" + optionIndex;
        return (
          <label className={styles.option} key={option} htmlFor={id}>
            <input
              type="radio"
              name={question.id}
              id={id}
              value={optionIndex}
              checked={onAnswer ? answer === optionIndex : undefined}
              required={!onAnswer && optionIndex === 0}
              onChange={onAnswer ? () => onAnswer(optionIndex) : undefined}
            />
            <span>{String.fromCharCode(65 + optionIndex)}. {option}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

function Explanation({
  question, item, checked, heading, showPrompt, favorite,
}: {
  question: PublicPracticeQuestion;
  item: PracticeFeedback;
  checked: string;
  heading?: React.Ref<HTMLHeadingElement>;
  showPrompt?: boolean;
  favorite?: React.ReactNode;
}) {
  return (
    <article className={["card", styles.explanation].join(" ")}>
      {showPrompt && <p className={styles.topic}>{question.topic}</p>}
      <h3 ref={heading} tabIndex={heading ? -1 : undefined}>{showPrompt ? question.prompt : "Answer feedback"}</h3>
      <p><strong>{item.correct === item.selected ? "Correct" : "Incorrect"}</strong></p>
      {favorite}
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
      <p><a href={item.source.url}>{item.source.title}</a>{" · Checked "}<time dateTime={checked}>{checked}</time></p>
    </article>
  );
}

function ScoredPractice({
  questions, completed, attemptId, startedAt, owner, heading, onRestart, topicTitles,
}: {
  questions: PublicPracticeQuestion[];
  completed: NonNullable<Sitting["completed"]>;
  attemptId: string;
  startedAt: number;
  owner?: string;
  heading: React.Ref<HTMLHeadingElement>;
  onRestart: () => void;
  topicTitles: Record<string, string>;
}) {
  const { results, finishedAt } = completed;
  const { data, status } = useCanadaLearning();
  const [saveStatus, setSaveStatus] = useState<"saving" | "saved" | "error">("saving");
  const [retryCount, retrySave] = useState(0);
  const [favoriteError, setFavoriteError] = useState("");
  const [favoritePending, setFavoritePending] = useState<string>();
  const firstMiss = results.items.find((item) => item.selected !== item.correct);
  const seconds = Math.max(0, Math.round((finishedAt - startedAt) / 1000));

  useEffect(() => {
    if (!owner) return;
    let active = true;
    setSaveStatus("saving");
    void (async () => {
      let saved = false;
      try {
        if (owner === await canadaLearningOwner()) {
          saved = await recordCanadaAttempt({
            id: attemptId,
            startedAt,
            finishedAt,
            items: results.items.map((item) => ({
              questionId: item.id,
              topic: item.topic,
              correct: item.selected === item.correct,
            })),
          }, owner);
        }
      } catch { /* The score remains available and saving can be retried. */ }
      if (active) setSaveStatus(saved ? "saved" : "error");
    })();
    return () => { active = false; };
  }, [attemptId, finishedAt, owner, results, startedAt, retryCount]);

  async function favorite(id: string, selected: boolean) {
    setFavoritePending(id);
    try {
      if (await canadaLearningOwner() !== owner || !await setCanadaFavorite(id, selected, owner)) {
        throw new Error();
      }
      setFavoriteError("");
    } catch {
      setFavoriteError("Could not update your favorites. Try again.");
    } finally {
      setFavoritePending(undefined);
    }
  }

  return (
    <section className={"grid " + styles.stack} aria-labelledby="practice-result-heading" data-canada-drone-practice-result>
      <div className="card">
        <h2 id="practice-result-heading" ref={heading} tabIndex={-1}>You scored {results.score} out of {questions.length}</h2>
        <p>{Math.round(results.score * 100 / questions.length)}% correct · Elapsed time {Math.floor(seconds / 60)}m {seconds % 60}s</p>
        {owner && (
          <p role="status">
            {saveStatus === "saved" ? "Saved in this browser." : saveStatus === "saving" ? "Saving practice history…" : "Could not save the attempt."}
          </p>
        )}
        <div className={"row " + styles.actions}>
          {owner && saveStatus === "error" && <button className="btn btn-ghost" type="button" onClick={() => retrySave((value) => value + 1)}>Retry save</button>}
          <button className="btn btn-ghost" type="button" onClick={onRestart}>Try again</button>
        </div>
      </div>
      {firstMiss && (
        <div className="card">
          <h3>Next step</h3>
          <p className="study-copy">Read the study guide lesson for the first question you missed.</p>
          <div className="row">
            <Link className="btn btn-primary" href={exam.paths.guide + firstMiss.topic + "/"}>Review the lesson</Link>
          </div>
        </div>
      )}
      <div className="card">
        <h3>Questions by domain</h3>
        <ul>
          {[...new Set(results.items.map((item) => item.topic))].map((topic) => {
            const items = results.items.filter((item) => item.topic === topic);
            return <li key={topic}><Link href={exam.paths.guide + topic + "/"}>{topicTitles[topic] ?? topic}</Link>{" · "}{items.filter((item) => item.selected === item.correct).length} / {items.length} correct</li>;
          })}
        </ul>
      </div>
      {favoriteError && <p role="alert">{favoriteError}</p>}
      {results.items.map((item, index) => (
        <Explanation
          key={item.id}
          question={questions[index]!}
          item={item}
          checked={results.sourcesChecked}
          showPrompt
          favorite={owner && status === "ready" ? (
            <button
              className="btn btn-ghost"
              type="button"
              aria-pressed={Boolean(data.favorites[item.id])}
              disabled={favoritePending !== undefined}
              onClick={() => void favorite(item.id, !data.favorites[item.id])}
            ><BookmarkIcon /> Favorite</button>
          ) : undefined}
        />
      ))}
    </section>
  );
}

export function PlainPracticeForm({ questions, domain, sessionPath }: Questions) {
  const [result, submit] = useActionState(submitPractice.bind(null, domain), null, sessionPath);
  if (result?.status === "graded") return (
    <section className={"grid " + styles.stack} aria-labelledby="plain-result">
      <h2 id="plain-result">You scored {result.results.score} out of {questions.length}</h2>
      {result.results.items.map((item, index) => (
        <Explanation key={item.id} question={questions[index]!} item={item} checked={result.results.sourcesChecked} showPrompt />
      ))}
    </section>
  );
  return (
    <form action={submit} className={"grid " + styles.stack} aria-labelledby="plain-practice">
      <h2 id="plain-practice">Answer the practice questions</h2>
      {result?.status === "invalid" && <p role="alert">Choose one answer for every question, then submit again.</p>}
      {questions.map((question) => <AnswerOptions key={question.id} question={question} />)}
      <div><button type="submit" className="btn btn-primary">Submit answers</button></div>
    </form>
  );
}
