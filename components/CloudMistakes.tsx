"use client";

import { LearningUpgrade } from "@/components/LearningUpgrade";
import { clientStatePro } from '@/lib/state-pro';
import { isFreeState } from '@/lib/free-state-catalog';

import { fetchAccount } from "@/lib/client-account";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { TutorPanel } from "@/components/TutorPanel";
import { caPaths } from "@/lib/ca-site";
import { topics } from "@/data/exam-config";
import { caStudyLabel, caStudyTopics } from "@/lib/ca-topics";
import { hiPaths } from "@/lib/hi-site";
import { hiStudyLabel, hiStudyTopics } from "@/lib/hi-topics";
import { MistakeActions, mistakeTargets } from "@/components/MistakeActions";
import { publishReviewSave } from "@/components/SaveForReview";
import { Breadcrumb } from "@/components/Breadcrumb";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { READ_TIMEOUT_MS } from "@/lib/loading-policy";
import { topicLabel } from "@/lib/quiz-ui";
import { paths } from "@/lib/paths";
import { readCaAttempt, latestCaQuick, type CaQuickAttempt } from "@/lib/ca-attempts";
import { listPhase } from "@/lib/list-phase";
import { markMistakePromptSeen, mistakePrompt, readMistakePrompts, type MistakeAction, type MistakePrompt } from "@/lib/mistake-prompts";
import { packFor } from "@/lib/client-pack";
import { savedInNotebook } from "@/lib/review-save";
import { syncCaAttempts } from "@/lib/ca-sync";
import type { Question, StateCode } from "@/lib/types";
import type { QuestionStat } from "@/lib/store/types";

const ExamRunner = dynamic(() => import("@/components/ExamRunner").then(module => module.ExamRunner), {
  loading: () => <LoadingFeedback pending label="Loading practice questions…" variant="panel" />,
});

function dueNow(stat: QuestionStat) {
  return Boolean(stat.nextReviewAt) && Date.parse(stat.nextReviewAt as string) <= Date.now();
}

function notebookHref(base: string, topic: string, attempt: string, favorites = false) {
  const params = new URLSearchParams();
  if (topic && topic !== "all") params.set("topic", topic);
  if (attempt) params.set("attempt", attempt);
  if (favorites) params.set("view", "favorites");
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

export function CloudMistakes({ initialTopic, stateCode = "AZ", attemptId = "" }: { initialTopic?: string; stateCode?: StateCode; attemptId?: string }) {
  const onCa = stateCode === "CA";
  const onHi = stateCode === "HI";
  const pack = packFor(stateCode);
  const topicPractice = onCa || onHi || Boolean(pack);
  const practiceState = stateCode;
  const site = pack ? pack.paths : onHi ? hiPaths : onCa ? caPaths : paths;
  type Prompt = { questionId: string; question_text: string; topic: string; study_topic?: string; is_free: boolean; concept_ids?: string[] };
  const [prompts, setPrompts] = useState<Record<string, Prompt>>({});
  const [deliveryToken, setDeliveryToken] = useState("");
  const topicChoices = pack
    ? pack.topics.map((item) => ({ id: item.id, short: item.label }))
    : topicPractice
    ? (onHi ? hiStudyTopics : caStudyTopics).map((item) => ({ id: item.id, short: item.label }))
    : topics.map((item) => ({ id: item.id, short: item.short }));
  const router = useRouter();
  const search = useSearchParams();
  const showFavorites = search.get("view") === "favorites";
  const [stats, setStats] = useState<QuestionStat[]>([]);
  const allowedTopics = new Set<string>(topicChoices.map((item) => item.id));
  const [topic, setTopic] = useState<string>(initialTopic && allowedTopics.has(initialTopic) ? initialTopic : "all");
  const [queue, setQueue] = useState<Question[] | null>(null);
  const [isPro, setIsPro] = useState(false);
  const [needAuth, setNeedAuth] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [practiceError, setPracticeError] = useState("");
  const scopeKey = [stateCode, attemptId, showFavorites].join(":");
  const [readyScope, setReadyScope] = useState("");
  const ready = readyScope === scopeKey;
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [syncMessage, setSyncMessage] = useState("");
  const [collection, setCollection] = useState<"all" | "incorrect" | "saved">("all");
  const source = showFavorites ? "favorites" : collection;
  function setSource(next: typeof source) {
    if (next !== "favorites") setCollection(next);
    if ((next === "favorites") === showFavorites) return;
    const query = new URLSearchParams(search.toString());
    if (next === "favorites") query.set("view", "favorites"); else query.delete("view");
    const suffix = query.toString();
    router.push(site.mistakes + (suffix ? "?" + suffix : ""), { scroll: false });
  }
  const requestId = useRef(0);
  const readController = useRef<AbortController | null>(null);
  const pendingIds = useRef(new Set<string>());
  const [pending, setPending] = useState<Record<string, string>>({});
  const [actionErrors, setActionErrors] = useState<Record<string, string>>({});
  const [actionMessage, setActionMessage] = useState("");
  const [scopeIds, setScopeIds] = useState<string[] | null>(null);
  const [scopeSummary, setScopeSummary] = useState("");
  const [scopeNote, setScopeNote] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [importAttempt, setImportAttempt] = useState<CaQuickAttempt | null>(null);
  const [importMessage, setImportMessage] = useState("");
  const [importError, setImportError] = useState("");
  const [importBusy, setImportBusy] = useState(false);
  const [seen, setSeen] = useState({ mastered: false, favorite: false });
  const [prompt, setPrompt] = useState<{ stat: QuestionStat; action: MistakeAction; copy: MistakePrompt } | null>(null);
  const userIdRef = useRef("");
  const dialogRef = useRef<HTMLDivElement>(null);

  function clearNotebook() {
    userIdRef.current = "";
    setReadyScope("");
    setStats([]);
    setPrompts({});
    setDeliveryToken("");
    setScopeIds(null);
    setScopeSummary("");
    setScopeNote("");
    setSyncMessage("");
    setQueue(null);
    setPrompt(null);
    setShowUpgrade(false);
    setImportOpen(false);
    setImportAttempt(null);
    setImportMessage("");
    setImportError("");
    setActionErrors({});
    setActionMessage("");
  }

  async function load({ sync = true }: { sync?: boolean } = {}) {
    if (pendingIds.current.size) return;
    const id = ++requestId.current;
    readController.current?.abort();
    const controller = new AbortController();
    readController.current = controller;
    setLoadError("");
    setLoading(true);
    setNeedAuth(false);

    async function read(owner: string) {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Phoenix";
      const day = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      const params = new URLSearchParams({ state: stateCode, timeZone: zone, day, account: owner });
      if (showFavorites) params.set("view", "favorites");
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(READ_TIMEOUT_MS)]);
      const [response, scope] = await Promise.all([
        fetch("/api/mistakes/?" + params, { cache: "no-store", signal }),
        resolveScope(owner, attemptId, signal),
      ]);
      if (id !== requestId.current || pendingIds.current.size) return false;
      if (response.status === 401 || response.status === 409) {
        clearNotebook();
        setNeedAuth(response.status === 401);
        if (response.status === 409) setLoadError("Your account changed. Reload your saved questions.");
        return false;
      }
      if (!response.ok) throw new Error("mistakes");
      const data = await response.json();
      if (id !== requestId.current || pendingIds.current.size) return false;
      const records = showFavorites ? data.favorites : data.mistakes;
      if (data.state !== stateCode || data.accountId !== owner || !Array.isArray(records)) throw new Error("mistakes");
      setPrompts(Object.fromEntries((Array.isArray(data.prompts) ? data.prompts : []).map((item: Prompt) => [item.questionId, item])));
      setDeliveryToken(typeof data.deliveryToken === "string" ? data.deliveryToken : "");
      setScopeIds(scope.ids);
      setScopeSummary(scope.summary);
      setScopeNote(scope.note);
      setStats(records);
      setReadyScope(scopeKey);
      return true;
    }

    let owner: string | undefined;
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(READ_TIMEOUT_MS)]);
      const me = await (await fetchAccount({ signal })).json();
      if (id !== requestId.current || pendingIds.current.size) return;
      if (!me.user) {
        clearNotebook();
        setNeedAuth(true);
        return;
      }
      owner = me.user.id as string;
      if (userIdRef.current && userIdRef.current !== owner) clearNotebook();
      userIdRef.current = owner;
      setSeen(readMistakePrompts(window.localStorage, owner));
      setIsPro(clientStatePro(me.user, stateCode));
      if (!await read(owner)) return;
    } catch (error) {
      if (id === requestId.current) setLoadError(error instanceof DOMException && error.name === "TimeoutError"
        ? "Loading your saved questions timed out." : "Could not load your questions.");
      return;
    } finally {
      if (id === requestId.current) setLoading(false);
    }
    if (!sync || id !== requestId.current) return;
    try {
      const result = await syncCaAttempts(stateCode, owner);
      if (id !== requestId.current || userIdRef.current !== owner || pendingIds.current.size) return;
      setSyncMessage(result.message || "");
      if (result.imported) {
        setLoading(true);
        await read(owner);
      }
    } catch {
      if (id === requestId.current) setSyncMessage("Could not refresh synced practice. Your saved questions are still visible.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  async function resolveScope(userId: string, requested: string, signal: AbortSignal) {
    if (!requested) return { ids: null as string[] | null, summary: "", note: "" };
    const local = readCaAttempt(userId, requested, practiceState);
    if (local && local.owner === userId) {
      return {
        ids: local.wrongIds,
        summary: `This practice · ${new Date(local.finishedAt).toLocaleString("en-US")} · ${local.correctIds.filter(id => !local.unscoredIds?.includes(id)).length}/${local.questionIds.length - (local.unscoredIds?.length || 0)} · ${local.wrongIds.length} missed`,
        note: "",
      };
    }
    const scope = await fetch(`/api/mistakes/?state=${practiceState}&attempt=${encodeURIComponent(requested)}`, { cache: "no-store", signal }).catch(() => null);
    if (!scope?.ok) return { ids: null, summary: "", note: "Could not check that practice. Showing all saved records for this state." };
    const body = await scope.json().catch(() => null);
    const row = Array.isArray(body?.recent) ? body.recent.find((item: { id?: string }) => item.id === requested) : null;
    if (row && body?.state === (practiceState)) {
      const wrongIds = Array.isArray(row.wrongIds) ? row.wrongIds.filter((item: unknown) => typeof item === "string") : [];
      return {
        ids: wrongIds,
        summary: `This practice · ${row.label || "Practice"} · ${row.correct}/${row.total} · ${wrongIds.length} missed`,
        note: "",
      };
    }
    return { ids: null, summary: "", note: "That practice is not on this account. Showing every saved record for this state." };
  }

  async function updateRecord(stat: QuestionStat, action: "mastered" | "favorite" | "remove" | "save", includeNotebook?: boolean) {
    const questionId = stat.questionId;
    const accountId = userIdRef.current;
    if (!accountId || pendingIds.current.has(questionId)) return;
    pendingIds.current.add(questionId);
    setPending((current) => ({ ...current, [questionId]: action }));
    setActionErrors((current) => ({ ...current, [questionId]: "" }));
    setActionMessage("");
    // An earlier refresh must not overwrite a successful mutation.
    ++requestId.current;
    readController.current?.abort();
    setLoading(false);
    try {
      const patch = action === "save"
        ? { saveForReview: includeNotebook !== undefined || !stat.savedForReview, includeNotebook }
        : action === "mastered" ? { mastered: true }
        : action === "remove" ? { remove: true } : { favorited: !stat.favorited };
      const response = await fetch("/api/mistakes/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, accountId, ...patch }),
        signal: AbortSignal.timeout(30000),
      });
      if (response.status === 401 || response.status === 409) {
        clearNotebook();
        setNeedAuth(response.status === 401);
        if (response.status === 409) setLoadError("Your account changed. Reload your saved questions.");
        return;
      }
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.ok !== true) {
        throw new Error(data?.error || "Could not update this question. Please try again.");
      }
      if (userIdRef.current !== accountId) return;
      if (action === "favorite" && (data.stat?.questionId !== questionId || data.stat.favorited !== patch.favorited)) {
        throw new Error("Could not confirm this favorite. Reload the notebook and try again.");
      }
      ++requestId.current;
      if (action === "save") {
        const saved = Boolean(data.savedForReview);
        const inNotebook = Boolean(data.savedInNotebook);
        if (saved !== patch.saveForReview || (includeNotebook !== undefined && inNotebook !== includeNotebook)) {
          throw new Error("Could not update this question. Please try again.");
        }
        setStats((current) => current.flatMap((row) => {
          if (row.questionId !== questionId) return [row];
          if (!showFavorites && row.wrongCount === 0 && !inNotebook) return [];
          return [{ ...row, savedForReview: saved, dailyStudyOnly: saved && !inNotebook, nextReviewAt: data.nextReviewAt }];
        }));
        setActionMessage(saved
          ? `${inNotebook ? "Added to Daily Study and Wrong Answers." : "Added to Daily Study."}${data.nextReviewAt ? ` Next review ${new Date(data.nextReviewAt).toLocaleString("en-US")}.` : ""}`
          : "Removed from the review plan.");
        publishReviewSave(questionId, saved);
      } else {
        setStats((current) => action === "favorite"
          ? current.map((row) => row.questionId === questionId ? { ...row, favorited: data.stat.favorited } : row)
          : action === "mastered" && showFavorites
            ? current.map((row) => row.questionId === questionId ? data.stat : row)
            : current.filter((row) => row.questionId !== questionId));
        if (userIdRef.current && (action === "mastered" || (action === "favorite" && !stat.favorited))) {
          markMistakePromptSeen(window.localStorage, userIdRef.current, action === "mastered" ? "mastered" : "favorite");
          setSeen(readMistakePrompts(window.localStorage, userIdRef.current));
        }
        setActionMessage(action === "mastered" ? "Question marked as mastered."
          : action === "remove" ? "Record deleted." : stat.favorited ? "Favorite removed." : "Question favorited.");
        if (action === "mastered" || action === "remove") publishReviewSave(questionId, false);
      }
      window.dispatchEvent(new Event("az-mistakes-change"));
      router.refresh();
    } catch (error) {
      setActionErrors((current) => ({ ...current, [questionId]:
        error instanceof Error && error.name === "TimeoutError"
          ? "This request timed out. Refresh the list to check whether the change was saved."
          : error instanceof Error && error.name !== "TypeError"
            ? error.message : "Could not update this question. Check your connection and try again." }));
    } finally {
      pendingIds.current.delete(questionId);
      setPending((current) => ({ ...current, [questionId]: "" }));
    }
  }

  useEffect(() => {
    setQueue(null);
    setPrompt(null);
    setShowUpgrade(false);
    void load();
    function onSave() { void load({ sync: false }); }
    function onPageShow(event: PageTransitionEvent) {
      if (!event.persisted) return;
      clearNotebook();
      pendingIds.current.clear();
      setPending({});
      void load();
    }
    window.addEventListener("az-review-save", onSave);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      ++requestId.current;
      readController.current?.abort();
      window.removeEventListener("az-review-save", onSave);
      window.removeEventListener("pageshow", onPageShow);
    };
    // A new state or sitting starts a new request. Mutations keep their own refresh lock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey]);

  useEffect(() => {
    setTopic(initialTopic && allowedTopics.has(initialTopic) ? initialTopic : "all");
  }, [initialTopic]);

  useEffect(() => {
    if (!prompt) return;
    dialogRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setPrompt(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prompt]);

  const byTopic = stats.filter((s) => {
    if (topic === "all") return true;
    const question = prompts[s.questionId];
    if (!topicPractice) return s.topic === topic;
    return question?.study_topic === topic || (isFreeState(stateCode) && s.chapter === topic);
  });
  const filtered = byTopic.filter((s) => {
    if (scopeIds && !scopeIds.includes(s.questionId)) return false;
    if (source === "incorrect") return s.wrongCount > 0;
    if (source === "saved") return savedInNotebook(s);
    if (source === "favorites") return s.favorited;
    return true;
  });
  const due = filtered.filter(dueNow);
  const nextReview = filtered
    .map((s) => s.nextReviewAt)
    .filter((value): value is string => Boolean(value))
    .sort()[0];
  const phase = listPhase(ready && filtered.length > 0 ? "ready" : loadError ? "error" : ready && !loading ? "ready" : "loading", filtered.length);
  const returnTo = notebookHref(site.mistakes, topic, attemptId, showFavorites);
  const scopedCount = stats.filter((row) => !scopeIds || scopeIds.includes(row.questionId)).length;

  function selectTopic(id: string) {
    setTopic(id);
    router.replace(notebookHref(site.mistakes, id, attemptId, showFavorites), { scroll: false });
  }

  function viewAllRecords() {
    setScopeIds(null);
    setScopeSummary("");
    setScopeNote("");
    router.replace(notebookHref(site.mistakes, topic, "", showFavorites), { scroll: false });
  }

  function requestAction(stat: QuestionStat, action: "mastered" | "favorite" | "remove" | "save", includeNotebook?: boolean) {
    if (pendingIds.current.has(stat.questionId)) return;
    if (action === "save") {
      void updateRecord(stat, action, includeNotebook);
      return;
    }
    const copy = mistakePrompt(action, { favorited: stat.favorited, seenMastered: seen.mastered, seenFavorite: seen.favorite });
    if (copy) {
      setPrompt({ stat, action, copy });
      return;
    }
    void updateRecord(stat, action);
  }

  function begin() {
    setPracticeError("");
    const rows = filtered.flatMap((stat) => {
      const prompt = prompts[stat.questionId];
      return prompt?.question_text ? [prompt] : [];
    }).slice(0, 40);
    if (!rows.length) {
      if (!isPro && filtered.some(stat => prompts[stat.questionId]?.is_free === false)) setShowUpgrade(true);
      else setPracticeError("There are no available questions in this selection. Your records are still saved.");
      return;
    }
    setQueue(rows.map((prompt) => ({ question_id: prompt.questionId, state: stateCode, is_free: prompt.is_free, topic: prompt.topic, study_topic: prompt.study_topic, concept_ids: prompt.concept_ids, question_text: prompt.question_text, options: [], correct_option: "", explanation: "" }) as unknown as Question));
  }

  async function importMistakes() {
    const attempt = importAttempt;
    const accountId = userIdRef.current;
    if (!attempt || attempt.mode !== "quick" || attempt.owner !== accountId || !accountId || importBusy) return;
    setImportBusy(true);
    setImportError("");
    setImportMessage("");
    try {
      const response = await fetch("/api/progress/import/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({ accountId, state: attempt.state, examId: attempt.id, finishedAt: attempt.finishedAt,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          questions: attempt.questionIds.map(questionId => ({ questionId,
            questionVersion: attempt.questionVersions?.[questionId] ?? 1,
            selected: attempt.originalAnswers[questionId], attemptId: attempt.attemptIds[questionId] })),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.ok !== true) throw new Error(data?.error || "Could not import this practice.");
      if (userIdRef.current !== accountId) return;
      setImportMessage(data.duplicate ? "This practice is already synced." : "Practice synced. Your newer review decisions were kept.");
      await load();
    } catch (reason) {
      setImportError(reason instanceof Error && reason.name !== "TimeoutError" ? reason.message : "Could not import this practice. Try again.");
    } finally {
      setImportBusy(false);
    }
  }

  function shell(children: ReactNode) {
    return (
      <main className="wrap hero">
        <Breadcrumb items={[{ name: "Home", path: site.home }, { name: "Wrong Answers", path: site.mistakes }]} />
        <h1>Wrong-answer notebook</h1>
        {children}
      </main>
    );
  }

  if (needAuth) {
    return shell(
      <div className="card">
        <p>Sign in to practice the questions you missed. Your place is saved.</p>
        <Link className="btn btn-primary" href={`${site.login}?next=${encodeURIComponent(returnTo)}`}>
          Sign in
        </Link>
      </div>,
    );
  }

  if (queue && ready) {
    return shell(
      <div>
        <button className="btn btn-ghost" type="button" onClick={() => { setQueue(null); load(); }}>
          Back
        </button>
        <ExamRunner mode="weak" practice review preset={queue} deliveryToken={deliveryToken} isPro={stateCode === "CT" || stateCode === "NC" || stateCode === "IN" || isFreeState(stateCode) ? isPro : topicPractice ? true : isPro} sittingMode={`review-${source}-${topic}${stateCode === "CT" || (isFreeState(stateCode) && attemptId) ? `-${attemptId || "all"}` : ""}`} stateCode={stateCode} />
      </div>,
    );
  }

  const emptyCopy = scopeIds && scopedCount === 0
    ? "No mistakes in this practice."
    : stats.length > 0
      ? "Nothing matches this filter."
      : source === "favorites" ? "No favorites yet."
      : source === "saved"
        ? "No questions saved."
        : source === "incorrect"
          ? "No missed questions."
          : "No missed or saved questions on this account yet.";

  return shell(
    <div>
      {ready && !loadError && isPro ? (
        <p className="notice">Pro is active. Missed questions and questions you save stay on this account.</p>
      ) : null}
      {ready && !loadError && !isPro && !topicPractice ? (
        <p className="notice">
          Missed questions and questions you save stay on this account. Pro adds the rest of the practice bank.{" "}
          <Link href={paths.pricing} data-upgrade-source="wrong_answers">View Pro</Link>
        </p>
      ) : null}
      {ready && onCa ? <p className="notice">Missed California questions and questions you save stay on this account.</p> : null}
      {ready && onHi ? <p className="notice">Missed Hawaii questions and questions you save stay on this account.</p> : null}
      {ready && scopeSummary ? (
        <p className="notice">
          {scopeSummary}{" "}
          <button className="btn btn-ghost" type="button" onClick={viewAllRecords}>View all records</button>
        </p>
      ) : null}
      {ready && scopeNote ? <p className="notice" role="status">{scopeNote}</p> : null}
      {ready && syncMessage ? <p className="notice" role="status">{syncMessage} <button className="btn btn-ghost" onClick={() => void load()}>Retry sync</button></p> : null}
      <LoadingFeedback pending={loading} label={ready ? "Refreshing your saved questions…" : "Loading your saved questions…"}
        detail="Checking your account and loading your notebook."
        onRetry={() => void load()} variant={ready ? "inline" : "panel"} />
      {ready ? (
      <>
      <div className="tool-row" aria-label="Review source">
        <button className={`chip ${source === "all" ? "on" : ""}`} type="button" onClick={() => setSource("all")}>All</button>
        <button className={`chip ${source === "incorrect" ? "on" : ""}`} type="button" onClick={() => setSource("incorrect")}>Incorrect</button>
        <button className={`chip ${source === "saved" ? "on" : ""}`} type="button" onClick={() => setSource("saved")}>Saved</button>
        <button className={`chip ${source === "favorites" ? "on" : ""}`} type="button" aria-pressed={source === "favorites"} onClick={() => setSource("favorites")}>Favorites</button>
      </div>
      <div className="tool-row">
        <button className={`chip ${topic === "all" ? "on" : ""}`} type="button" onClick={() => selectTopic("all")}>
          All
        </button>
        {topicChoices.map((item) => (
          <button key={item.id} className={`chip ${topic === item.id ? "on" : ""}`} type="button" onClick={() => selectTopic(item.id)}>
            {item.short}
          </button>
        ))}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <Link className="btn btn-primary" href={site.daily}>Open Daily Study</Link>
        <button className="btn btn-ghost" type="button" onClick={begin} disabled={filtered.length === 0 || !!loadError}>Practice wrong answers</button>
        {topicPractice ? <button className="btn btn-ghost" type="button" onClick={() => { setImportOpen((open) => !open); setImportError(""); const found = (attemptId && readCaAttempt(userIdRef.current, attemptId, practiceState)) || latestCaQuick(userIdRef.current, practiceState); setImportAttempt(found?.mode === "quick" ? found : latestCaQuick(userIdRef.current, practiceState)); }}>Import Mistakes</button> : null}
      </div>
      {showUpgrade && !isPro ? <LearningUpgrade feature="practice_questions" stateCode={stateCode} returnTo={returnTo} onBack={() => setShowUpgrade(false)} /> : null}
      {practiceError ? <p className="notice" role="status">{practiceError}</p> : null}
      <LoadingFeedback pending={importBusy || Object.values(pending).some(Boolean)}
        label="Saving your questions…" detail="Checking whether your notebook changes have been saved." />
      {importOpen && topicPractice ? (
        <div className="card import-panel">
          <h2>Import Mistakes</h2>
          {!importAttempt ? <p>No finished practice on this account can be imported.</p> : importAttempt.wrongIds.length === 0 ? (
            <p>No mistakes to import. Finished {new Date(importAttempt.finishedAt).toLocaleString("en-US")} with {importAttempt.correctIds.length} correct.</p>
          ) : (
            <>
              <p>Finished {new Date(importAttempt.finishedAt).toLocaleString("en-US")}. {importAttempt.wrongIds.length} missed. {importAttempt.wrongIds.filter((id) => stats.some((row) => row.questionId === id)).length} already saved.</p>
              <button className="btn btn-primary" type="button" disabled={importBusy} onClick={() => void importMistakes()}>{importBusy ? "Saving…" : "Import Mistakes"}</button>
            </>
          )}
          {importMessage ? <p className="notice" role="status">{importMessage}</p> : null}
          {importError ? <p className="form-error" role="alert">{importError}</p> : null}
        </div>
      ) : null}
      </>
      ) : null}
      {loadError ? (
        <div className="card">
          <p className="form-error" role="alert">{loadError}</p>
          <button className="btn btn-primary" type="button" onClick={() => void load()}>Retry</button>
        </div>
      ) : null}
      {ready && due.length === 0 && nextReview ? <p className="notice">Next review {new Date(nextReview).toLocaleString("en-US")}.</p> : null}
      {phase === "empty" ? (
        <div className="card">
          <p>{emptyCopy}</p>
          {stats.length === 0 && !scopeIds ? <Link className="btn btn-primary" href={site.practice}>Start a practice test</Link> : null}
        </div>
      ) : null}
      <p
        className="card"
        role="status"
        aria-live="polite"
        style={{
          position: "fixed",
          zIndex: 45,
          left: 16,
          right: 16,
          top: 80,
          margin: "0 auto",
          maxWidth: 480,
          background: "var(--surface)",
          display: actionMessage ? "block" : "none",
        }}
      >
        {actionMessage}
      </p>
      {ready && filtered.map((s) => {
        const q = prompts[s.questionId];
        if (!q?.question_text) return <article className="card" key={s.questionId} style={{ marginTop: 12 }}>
          <h3>Saved question · {s.questionId}</h3>
          <p>{s.wrongCount} missed · {s.rightCount} correct{s.mastered ? " · Mastered" : ""}</p>
          {q?.is_free === false && !isPro
            ? <><p>This question requires Pro or Lifetime Pro. Your record is saved on your account.</p><button className="btn btn-ghost" type="button" onClick={() => setShowUpgrade(true)}>View upgrade options</button></>
            : <p>The prompt is unavailable here. Your record is saved on your account.</p>}
          {s.favorited ? <button className="btn btn-ghost" type="button" disabled={Boolean(pending[s.questionId])} onClick={() => requestAction(s, "favorite")}>Remove favorite</button> : null}
          {actionErrors[s.questionId] ? <p className="form-error" role="alert">{actionErrors[s.questionId]}</p> : null}
        </article>;
        return (
          <article className="card" key={s.questionId} style={{ marginTop: 12 }}>
            <span className="kicker">
              {(onHi ? hiStudyLabel(q.study_topic || q.topic) : onCa ? caStudyLabel(q.study_topic || q.topic) : topicLabel(q.topic))} · {dueNow(s) ? "Due" : "Later"}
              {s.wrongCount > 0 ? " · Incorrect" : ""}
              {savedInNotebook(s) ? " · Saved" : ""}
            </span>
            <h3>{q.question_text}</h3>
            <p>
              {s.wrongCount > 0 ? `Wrong ${s.wrongCount} ${s.wrongCount === 1 ? "time" : "times"}` : "Saved for review"}
              {s.nextReviewAt ? ` · Next review ${new Date(s.nextReviewAt).toLocaleString("en-US")}` : ""}
            </p>
            <MistakeActions
              {...mistakeTargets(stateCode, q)}
              stat={s}
              pending={pending[s.questionId]}
              onAction={(action, includeNotebook) => requestAction(s, action, includeNotebook)}
            />
            <TutorPanel q={{ question_id: q.questionId, state: stateCode }} />
            {actionErrors[s.questionId] ? (
              <div className="form-error" role="alert">
                <p>{actionErrors[s.questionId]}</p>
                <button className="chip" type="button" disabled={Boolean(pending[s.questionId])} onClick={() => load()}>Refresh list</button>
              </div>
            ) : null}
          </article>
        );
      })}
      {prompt ? (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0, 0, 0, 0.32)", overflow: "auto" }}
          onClick={() => setPrompt(null)}
        >
          <div
            ref={dialogRef}
            className="card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mistake-prompt-title"
            tabIndex={-1}
            style={{ maxWidth: 480, margin: "18vh auto", background: "var(--surface)" }}
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="mistake-prompt-title">{prompt.copy.title}</h2>
            <p>{prompt.copy.body}</p>
            <div className="row">
              <button className="btn btn-ghost" type="button" onClick={() => setPrompt(null)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => {
                  const current = prompt;
                  setPrompt(null);
                  void updateRecord(current.stat, current.action);
                }}
              >
                {prompt.copy.confirm}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>,
  );
}
