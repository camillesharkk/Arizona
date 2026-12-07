"use client";

import { LearningUpgrade } from "@/components/LearningUpgrade";
import { MemberCopy } from "@/components/MemberCopy";
import { clientStatePro } from "@/lib/state-pro";

import { fetchAccount } from "@/lib/client-account";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { topics } from "@/data/exam-config";
import type { Difficulty } from "@/lib/types";
import type { Letter } from "@/lib/answer-sequence";
import { checkPracticeAnswer, gradePractice, withAnswerFeedback } from "@/lib/answer-feedback";
import { QuestionBlock, type AnswerCheckFailure } from "@/components/ExamRunner";
import { ExamNav, LoadingNote, QuestionJump, RestartPracticeDialog } from "@/components/QuizChrome";
import { loadProgress, recordAnswer, saveProgress, subscribeProgress } from "@/lib/storage";
import { clearSitting, readSitting, writeSitting } from "@/lib/sitting";
import { scrollUnderHeaderAfterLayout } from "@/lib/scroll-under-header";
import { SaveForReview } from "@/components/SaveForReview";
import { settleSave, SubmitStatus } from "@/components/SubmitStatus";
import { WrongAnswersLink } from "@/components/WrongAnswersLink";
import { paths } from "@/lib/paths";
import { caPaths } from "@/lib/ca-site";
import { hiPaths } from "@/lib/hi-site";
import { packFor } from "@/lib/client-pack";
import { TOPIC_PAGE_SIZE, topicPageOffset } from "@/lib/practice-topic";
import type { Question, StateCode } from "@/lib/types";

type TopicRequest = {
  controller: AbortController;
  seed: number;
  progress: { wrongIds: string[]; answeredIds: string[] };
};

class ChangedTopicSet extends Error {
  constructor() {
    super("This question set has changed. Your previous answers are still on this device.");
  }
}

export function QuestionsClient({
  topic,
  stateCode = "AZ",
  topicChoices,
  focusOnLoad = true,
}: {
  topic?: string;
  stateCode?: StateCode;
  questions?: Question[];
  topicChoices?: { id: string; short: string; label: string }[];
  focusOnLoad?: boolean;
}) {
  const pack = packFor(stateCode);
  const sitePaths = pack ? pack.paths : stateCode === "HI" ? hiPaths : stateCode === "CA" ? caPaths : paths;
  const topicList = topicChoices ?? pack?.topics.map(item => ({ ...item, short: item.label })) ?? topics;
  const [filter, setFilter] = useState<string>(topic ?? "all");
  const [difficulty, setDifficulty] = useState<"all" | Difficulty>("all");
  const [filtersReady, setFiltersReady] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("difficulty") === "hard") {
      setDifficulty("hard");
    }
    setFiltersReady(true);
  }, []);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, "A" | "B" | "C" | "D">>({});
  const [progress, setProgress] = useState(() => loadProgress(stateCode));
  const [resumed, setResumed] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => { if (done) window.dispatchEvent(new Event("notary-quiz-finished")); }, [done]);
  const [submitting, setSubmitting] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [pageError, setPageError] = useState<{ message: string; index: number; preview: boolean } | null>(null);
  const [pastIndex, setPastIndex] = useState<number | null>(null);
  const [isPro, setIsPro] = useState(false);
  const [owner, setOwner] = useState("guest");
  const [marked, setMarked] = useState<string[]>([]);
  const [explainOpen, setExplainOpen] = useState<Record<string, boolean>>({});
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [bootError, setBootError] = useState("");
  const [changedBank, setChangedBank] = useState(false);
  const [bootTry, setBootTry] = useState(0);
  const recordedIds = useRef<string[]>([]);
  const modeKey = `questions:${topic || filter}:${difficulty}`;
  const requestKey = `${stateCode}:${modeKey}:${bootTry}`;
  const ready = loadedKey === requestKey;
  const activeLoad = useRef<AbortController | null>(null);
  const requestRef = useRef<TopicRequest | null>(null);
  const tokenById = useRef<Record<string, string>>({});
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const [served, setServed] = useState<Record<string, Question>>({});
  const [questionIds, setQuestionIds] = useState<string[]>([]);
  const [questionVersions, setQuestionVersions] = useState<Record<string, number>>({});
  const [correctSession, setCorrectSession] = useState(0);
  const [pageMeta, setPageMeta] = useState({ total: 0, freeCount: 0, topicCount: 0 });
  const choiceLock = useRef<string | null>(null);
  const [pendingChoice, setPendingChoice] = useState<Letter>();
  const [answerFailures, setAnswerFailures] = useState<Record<string, AnswerCheckFailure | undefined>>({});
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const reviewScroll = useRef(0);
  const doneOnce = useRef(false);
  const [paging, setPaging] = useState(false);
  const pagingRef = useRef(false);
  const attemptIds = useRef<Record<string, string>>({});
  const pendingSaves = useRef<Promise<Response>[]>([]);
  const scrollIdx = useRef<number | null>(null);
  const scrollExplain = useRef(false);

  async function fetchPage(request: TopicRequest, offset: number, ids: string[], versions: Record<string, number>, savedAnswers: Record<string, Letter>) {
    const response = await fetch("/api/practice/batch/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      signal: AbortSignal.any([request.controller.signal, AbortSignal.timeout(30000)]),
      body: JSON.stringify({
        kind: "topic", state: stateCode, topic, filter, difficulty, seed: request.seed, offset,
        wrongIds: request.progress.wrongIds,
        unansweredIds: request.progress.answeredIds,
      }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || !Array.isArray(body.questions)) throw new Error(body.error || "Could not load this practice set.");
    if (body.questions.length && typeof body.token !== "string") throw new Error("Could not load this practice set.");
    const questions = body.questions as Question[];
    const expected = ids.slice(offset, offset + TOPIC_PAGE_SIZE);
    // Displayed answer letters depend on the complete ordered batch.
    if (expected.length && (expected.length !== questions.length || questions.some((item, i) =>
      expected[i] !== item.question_id || (versions[item.question_id] ?? 1) !== item.version
    ))) throw new ChangedTopicSet();
    const feedback = questions.some(item => savedAnswers[item.question_id])
      ? (await gradePractice(body.token, questions, savedAnswers, request.controller.signal)).questions
      : questions;
    return {
      questions,
      served: Object.fromEntries(feedback.map(item => [item.question_id, item])),
      token: body.token as string,
      meta: { total: Number(body.total) || questions.length, freeCount: body.freeCount || 0, topicCount: body.topicCount || 0 },
    };
  }

  useEffect(() => subscribeProgress(() => setProgress(loadProgress(stateCode))), [stateCode]);
  useEffect(() => {
    if (!filtersReady) return;
    const controller = new AbortController();
    activeLoad.current = controller;
    setBootError("");
    setPageError(null);
    setPaging(false);
    pagingRef.current = false;
    setAnswerFailures({});
    setPastIndex(null);
    scrollIdx.current = null;
    scrollExplain.current = false;
    doneOnce.current = false;

    async function boot() {
      try {
        const response = await fetchAccount({ signal: controller.signal });
        if (!response.ok) throw new Error("Could not load this practice set.");
        const data = await response.json();
        controller.signal.throwIfAborted();
        const nextOwner = data.user?.id || "guest";
        setOwner(nextOwner);
        const existing = readSitting(sessionStorage, nextOwner, modeKey, stateCode);
        const snapshot = progressRef.current;
        const savedIds = existing?.questionIds ?? [];
        const savedAnswers = existing?.answers ?? {};
        const request = {
          controller,
          seed: existing?.seed ?? Math.floor(Math.random() * 1_000_000_000),
          progress: existing?.topicProgress ?? {
            // Older sittings did not capture the filter input before these questions were answered.
            wrongIds: filter === "wrong" ? [...new Set([...savedIds, ...snapshot.wrongIds])].slice(0, 80) : [],
            answeredIds: filter === "unanswered" ? snapshot.answeredIds.filter(id => !savedIds.includes(id)).slice(0, 200) : [],
          },
        };
        const savedIndex = Math.min(existing?.idx ?? 0, Math.max(0, savedIds.length - 1));
        const savedVersions = existing?.questionVersions ?? {};
        const page = await fetchPage(request, topicPageOffset(savedIndex), savedIds, savedVersions, savedAnswers);
        if (controller.signal.aborted) return;
        requestRef.current = request;
        tokenById.current = Object.fromEntries(page.questions.map(item => [item.question_id, page.token]));
        setIsPro(clientStatePro(data.user, stateCode));
        setIdx(savedIndex);
        setAnswers(savedAnswers);
        setExplainOpen(existing?.explainOpen ?? {});
        setMarked(existing?.flaggedIds ?? []);
        recordedIds.current = existing?.recordedIds ?? [];
        attemptIds.current = existing?.attemptIds ?? {};
        setDone(Boolean(existing?.done));
        setResumed(Boolean(existing));
        setServed(page.served);
        setQuestionIds(existing ? savedIds : page.questions.map(item => item.question_id));
        setQuestionVersions({ ...savedVersions, ...Object.fromEntries(page.questions.map(item => [item.question_id, item.version])) });
        // Legacy sessions only recorded selections and local progress.
        setCorrectSession(existing?.topicCorrect ?? savedIds.filter(id => savedAnswers[id] && (
          page.served[id] ? page.served[id].correct_option === savedAnswers[id] : snapshot.answeredIds.includes(id) && !snapshot.wrongIds.includes(id)
        )).length);
        setPageMeta(page.meta);
        setLoadedKey(requestKey);
      } catch (error) {
        if (!controller.signal.aborted) {
          setChangedBank(error instanceof ChangedTopicSet);
          setBootError(error instanceof Error && error.name === "Error" ? error.message : "Could not load this practice set.");
        }
      }
    }
    void boot();
    return () => controller.abort();
  }, [filtersReady, requestKey, modeKey, filter, difficulty, topic, stateCode]);

  useEffect(() => {
    const request = requestRef.current;
    if (!ready || !request || !questionIds.length) return;
    try {
      writeSitting(sessionStorage, {
        version: 1,
        owner,
        state: stateCode,
        mode: modeKey,
        seed: request.seed,
        questionIds,
        questionVersions,
        topicProgress: request.progress,
        topicCorrect: correctSession,
        idx,
        answers,
        explainOpen,
        flaggedIds: marked,
        startedAt: null,
        timeLimitSeconds: null,
        done,
        examId: null,
        attemptIds: attemptIds.current,
        recordedIds: recordedIds.current,
        scored: false,
      });
    } catch {
      /* storage can be blocked */
    }
  }, [ready, modeKey, questionIds, questionVersions, correctSession, idx, answers, explainOpen, marked, done, owner, stateCode]);

  const safeIdx = Math.min(idx, Math.max(0, questionIds.length - 1));
  const q = served[questionIds[safeIdx]];
  const past = pastIndex == null ? undefined : served[questionIds[pastIndex]];
  const selected = q ? answers[q.question_id] : undefined;
  const checking = Boolean(pendingChoice);
  const lastQuestion = safeIdx + 1 >= Math.max(questionIds.length, pageMeta.total);
  const answered = progress.answeredIds.length;

  function attemptId(questionId: string) {
    if (!attemptIds.current[questionId]) attemptIds.current[questionId] = crypto.randomUUID();
    return attemptIds.current[questionId];
  }

  function showQuestion(index: number, preview: boolean) {
    setPastIndex(preview ? index : null);
    if (!preview) setIdx(index);
  }

  async function goTo(index: number, preview = false) {
    const request = requestRef.current;
    if (!request || pagingRef.current) return;
    setPageError(null);
    if (served[questionIds[index]]) {
      showQuestion(index, preview);
      return;
    }
    pagingRef.current = true;
    setPaging(true);
    const offset = topicPageOffset(index);
    try {
      const page = await fetchPage(request, offset, questionIds, questionVersions, answers);
      if (request.controller.signal.aborted) return;
      if (!page.questions[index - offset]) throw new ChangedTopicSet();
      for (const item of page.questions) tokenById.current[item.question_id] = page.token;
      if (offset >= questionIds.length) {
        setQuestionIds(ids => [...ids, ...page.questions.map(item => item.question_id)]);
      }
      setQuestionVersions(versions => ({ ...versions, ...Object.fromEntries(page.questions.map(item => [item.question_id, item.version])) }));
      setServed(current => ({ ...current, ...page.served }));
      setPageMeta(page.meta);
      showQuestion(index, preview);
    } catch (error) {
      if (!request.controller.signal.aborted) {
        const message = error instanceof Error && error.name === "Error" ? error.message : "Could not load the requested questions. Your answers are still here.";
        setPageError({ message, index, preview });
      }
    } finally {
      if (!request.controller.signal.aborted) {
        pagingRef.current = false;
        setPaging(false);
      }
    }
  }

  async function finishSet() {
    if (doneOnce.current || submitting) return;
    doneOnce.current = true;
    setSubmitError("");
    setSubmitting(true);
    const outcomes = await Promise.all(pendingSaves.current.map((save) => settleSave(save)));
    if (outcomes.some((outcome) => outcome === "fail")) {
      doneOnce.current = false;
      setSubmitting(false);
      setSubmitError("We couldn't save this set. Your answers are still here.");
      return;
    }
    setSubmitting(false);
    setDone(true);
  }

  function openPast() {
    if (safeIdx < 1) return;
    reviewScroll.current = window.scrollY;
    void goTo(safeIdx - 1, true);
  }

  function closePast() {
    const y = reviewScroll.current;
    setPastIndex(null);
    requestAnimationFrame(() => window.scrollTo(0, y));
  }

  useEffect(() => {
    if (!ready || !q) return;
    const open = Boolean(explainOpen[q.question_id]);
    const initial = scrollIdx.current === null;
    const idxChanged = scrollIdx.current !== safeIdx;
    const explainOpened = open && !scrollExplain.current;
    scrollIdx.current = safeIdx;
    scrollExplain.current = open;
    if (initial && !focusOnLoad) return;
    if (!idxChanged && !explainOpened) return;
    headingRef.current?.focus({ preventScroll: true });
    const explain = open ? document.querySelector(".home-exam .explain") : null;
    scrollUnderHeaderAfterLayout(open ? explain || headingRef.current : headingRef.current);
  }, [safeIdx, ready, q, explainOpen, focusOnLoad]);

  const selectedTopic: string | null =
    topic ?? (filter !== "all" && filter !== "wrong" && filter !== "unanswered" ? filter : null);
  const topicFreeCount = pageMeta.freeCount;
  const proOnlyTopic = Boolean(selectedTopic && !isPro && topicFreeCount === 0 && pageMeta.topicCount > 0);

  function resetLoad() {
    activeLoad.current?.abort();
    setLoadedKey(null);
    setBootError("");
    setChangedBank(false);
  }

  function restart(replace: boolean) {
    setConfirmRestart(false);
    if (!replace) return;
    clearSitting(sessionStorage, owner, modeKey, stateCode);
    resetLoad();
    setBootTry(n => n + 1);
  }

  return (
    <div>
      <search className="tool-row" aria-label="Question filters">
        {!topic &&
          (["all", "wrong", "unanswered", ...topicList.map((t) => t.id)]).map((id) => (
            <button
              key={id}
              className={`chip ${filter === id ? "on" : ""}`}
              type="button"
              aria-pressed={filter === id}
              disabled={checking}
              onClick={() => {
                if (filter === id) return;
                resetLoad();
                setFilter(id);
              }}
            >
              {id === "all" ? "All topics" : id === "wrong" ? "Wrong" : id === "unanswered" ? "Unanswered" : topicList.find((t) => t.id === id)?.short}
            </button>
          ))}
        {(["all", "easy", "medium", "hard"] as const).map((d) => (
          <button
            key={d}
            className={`chip ${difficulty === d ? "on" : ""}`}
            type="button"
            aria-pressed={difficulty === d}
            disabled={checking}
            onClick={() => {
              if (difficulty === d) return;
              resetLoad();
              setDifficulty(d);
            }}
          >
            {d}
          </button>
        ))}
      </search>
      {ready && <p className="notice">
        Answered {answered} · This session correct {correctSession} · Wrong notebook {progress.wrongIds.length}
      </p>}
      {confirmRestart && <RestartPracticeDialog onClose={restart} />}
      {!ready ? bootError ? (
        <div className="card">
          <p className="form-error" role="alert">{bootError}</p>
          <button className="btn btn-primary" type="button" onClick={() => {
            resetLoad();
            setBootTry(n => n + 1);
          }}>Retry</button>
          {changedBank && <button className="btn btn-ghost" type="button" onClick={() => setConfirmRestart(true)}>Start new</button>}
        </div>
      ) : <LoadingNote /> : proOnlyTopic && pack?.purchaseEnabled !== false ? (
        <LearningUpgrade feature="practice_questions" stateCode={stateCode}
          title={topicList.find(topic => topic.id === selectedTopic)?.label}
          sampleHref={sitePaths.practice + "?mode=quick"} sampleLabel="Start free Quick 10" />
      ) : proOnlyTopic ? (
        <div className="card">
          <h2>{topicList.find((t) => t.id === selectedTopic)?.label} is in the Pro bank</h2>
          <p>
            This topic has {pageMeta.topicCount}<MemberCopy member={<> practice questions and no starter questions. Quick 10 still uses the starter
            pool, and topics with starter questions can be practiced without Pro.
          </>}> practice questions and no free questions. Quick 10 still uses the free
            pool, and topics with free questions can be practiced without Pro.
          </MemberCopy></p>
          <Link className="btn btn-ghost" href={`${sitePaths.practice}?mode=quick`} style={{ marginLeft: 8 }}><MemberCopy member={<>
            Quick 10
          </>}>
            Free Quick 10
          </MemberCopy></Link>
        </div>
      ) : q && done ? (
        <div className="card">
          <h2>You finished this set.</h2>
          <p>{correctSession} of {questionIds.length} correct in this sitting.</p>
          <div className="row">
            <Link className="btn btn-primary" href={sitePaths.study}>Review the study guide</Link>
            <WrongAnswersLink className="btn btn-ghost" label="Review wrong answers" href={sitePaths.mistakes} stateCode={stateCode} />
          </div>
        </div>
      ) : q ? (
      <div className="home-exam" data-editorial-quiz-active="">
        <div className="row space">
          <span className="notice">Question {safeIdx + 1} of {questionIds.length}{resumed ? " · Resumed" : ""}</span>
          <button className="btn btn-ghost" type="button" disabled={checking} onClick={() => setConfirmRestart(true)}>Start new</button>
        </div>
        <div className="progress-bar" style={{ margin: "10px 0 18px" }}>
          <span style={{ width: `${((safeIdx + 1) / questionIds.length) * 100}%` }} />
        </div>
        <QuestionJump ids={questionIds} index={pastIndex ?? safeIdx} flagged={marked} onJump={goTo} disabled={checking || paging} />
        {safeIdx > 0 && pastIndex == null ? (
          <button className="card-corner-btn" type="button" disabled={checking || paging} onClick={openPast}>Previous answer</button>
        ) : null}
        {pastIndex != null && past ? (
          <QuestionBlock
            q={past}
            index={pastIndex}
            selected={answers[past.question_id]}
            reveal
            lockChoice
            isPro={isPro}
            marked={marked.includes(past.question_id)}
            extra={<SaveForReview key={past.question_id} questionId={past.question_id} hint={false} />}
            navigation={<button className="btn btn-ghost" type="button" disabled={paging} onClick={closePast}>Back to this question</button>}
            explainOpen={Boolean(explainOpen[past.question_id])}
            onToggleExplain={() => {
              const id = past.question_id;
              setExplainOpen((current) => ({ ...current, [id]: !current[id] }));
            }}
          />
        ) : (
          <QuestionBlock
            q={q}
            index={safeIdx}
            selected={pendingChoice ?? selected}
            reveal={!!selected}
            checking={checking}
            answerFailure={answerFailures[q.question_id]}
            compactFeedback
            lockChoice={!!selected || paging}
            headingRef={headingRef}
            onChoose={async (l) => {
                const id = q.question_id;
                const retryChoice = answerFailures[id]?.retryChoice;
                if (choiceLock.current || recordedIds.current.includes(id) || answers[id] || (retryChoice && retryChoice !== l)) return;
                choiceLock.current = id;
                setPendingChoice(l);
                const { feedback: revealed, retryable } = await checkPracticeAnswer({
                  token: tokenById.current[id],
                  questionId: id,
                  display: l,
                  attemptId: attemptId(id),
                });
                choiceLock.current = null;
                setPendingChoice(undefined);
                if (!revealed.correctOption) {
                  setAnswerFailures((current) => ({ ...current, [id]: { message: revealed.error, retryChoice: retryable ? l : undefined } }));
                  return;
                }
                if (answerFailures[id]) setAnswerFailures((current) => ({ ...current, [id]: undefined }));
                recordedIds.current = [...recordedIds.current, q.question_id];
                setServed(current => ({ ...current, [id]: withAnswerFeedback(q, revealed) }));
                setAnswers((a) => ({ ...a, [q.question_id]: l }));
                if (revealed.correct) setCorrectSession(total => total + 1);
                try {
                  recordAnswer(id, Boolean(revealed.correct), stateCode);
                  saveProgress({ lastQuestionId: id }, stateCode);
                } catch {
                  // Local storage can be blocked. The answer check has already succeeded.
                }
              }}
              marked={marked.includes(q.question_id)}
              onMark={() => setMarked((current) => current.includes(q.question_id) ? current.filter((id) => id !== q.question_id) : [...current, q.question_id])}
              isPro={isPro}
              extra={<SaveForReview key={q.question_id} questionId={q.question_id} hint={false} />}
              explainOpen={Boolean(explainOpen[q.question_id])}
              onToggleExplain={() => setExplainOpen((current) => ({ ...current, [q.question_id]: !current[q.question_id] }))}
              navigation={
                <>
                  <ExamNav
                    prevDisabled={checking || paging || safeIdx === 0 || submitting}
                    nextDisabled={submitting || paging || !selected}
                    onPrev={() => goTo(safeIdx - 1)}
                    onNext={() => (lastQuestion ? void finishSet() : void goTo(safeIdx + 1))}
                    nextLabel={lastQuestion ? "See results" : "Next"}
                    progress={`${safeIdx + 1} / ${questionIds.length}`}
                  />
                  {submitting ? <SubmitStatus /> : null}
                  {submitError ? (
                    <p className="form-error" role="alert">
                      {submitError}{" "}
                      <button className="btn btn-ghost" type="button" onClick={() => void finishSet()}>Try again</button>
                    </p>
                  ) : null}
                </>
              }
            />
        )}
        {paging && <LoadingNote text="Loading questions…" />}
        {pageError && (
          <p className="form-error" role="alert">
            {pageError.message}{" "}
            <button className="btn btn-ghost" type="button" onClick={() => void goTo(pageError.index, pageError.preview)}>Retry loading questions</button>
          </p>
        )}
      </div>
      ) : <p role="status">No questions match these filters.</p>}
    </div>
  );
}
