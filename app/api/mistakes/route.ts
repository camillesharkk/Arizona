import { isFreeState } from "@/lib/free-state-catalog";
import { canAccessQuestion, hasStatePro } from "@/lib/entitlements";
import { NextResponse } from "next/server";
import { z } from "zod";
import { historicalAzQuestions } from "@/data/questions";
import { publishedCaQuestions } from "@/data/ca-questions";
import { publishedHiQuestions } from "@/data/hi-questions";
import { serverQuestionById as questionById } from "@/lib/server-questions";
import { savedInNotebook, savedReviewStat } from "@/lib/review-save";
import { localDate } from "@/lib/calendar";
import { recentCaExams, savedPracticeChecks } from "@/lib/ca-daily-shape";
import { compareMistakes, DEFAULT_STUDY_TIME_ZONE, isDue } from "@/lib/review-schedule";
import { getSession } from "@/lib/session";
import { getStore } from "@/lib/store";
import { productionStateBlocked } from "@/lib/state-release";
import { signPractice } from "@/lib/practice-token";
import { questionByBankId } from "@/lib/practice-draw";
import type { QuestionStat } from "@/lib/store/types";
import { editorialUpdateByQuestion } from "@/data/question-editorial-events";
import { needsUpdatedReview } from "@/lib/editorial-updates";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const body = z
    .object({
      questionId: z.string(),
      accountId: z.string().min(1).optional(),
      mastered: z.boolean().optional(),
      favorited: z.boolean().optional(),
      remove: z.boolean().optional(),
      saveForReview: z.boolean().optional(),
      includeNotebook: z.boolean().optional(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!body.success || (body.data.includeNotebook !== undefined && body.data.saveForReview !== true)) {
    return NextResponse.json({ error: "Invalid" }, { status: 400 });
  }
  if (body.data.accountId && body.data.accountId !== session.id) return NextResponse.json({ error: "Account changed. Reload your notebook before trying again." }, { status: 409 });
  if (productionStateBlocked(body.data.questionId.split("-")[0].toUpperCase())) return NextResponse.json({ error: "State not available" }, { status: 404 });
  const store = await getStore();
  const update = async () => {
    if (typeof body.data.saveForReview === "boolean") {
      const question = [...historicalAzQuestions(), ...publishedCaQuestions(), ...publishedHiQuestions(), questionById(body.data.questionId)].find((item) => item && item.question_id === body.data.questionId);
      if (!question) return NextResponse.json({ error: "Not found" }, { status: 404 });
      if (question.state === "IN" && !await canAccessQuestion(session.id, question)) return NextResponse.json({ error: "Indiana Pro required" }, { status: 402 });
      const stat = await store.getStat(session.id, body.data.questionId);
      if ((question.state === "CT" || isFreeState(question.state)) && !stat && !await canAccessQuestion(session.id, question)) {
        return NextResponse.json({ error: "Pro required" }, { status: 402 });
      }
      const planState = question.state;
      const plan = await store.getStudyPlan(session.id, planState);
      const timeZone = (plan?.document as { settings?: { timeZone?: string } } | undefined)?.settings?.timeZone || DEFAULT_STUDY_TIME_ZONE;
      const next = savedReviewStat(stat, question, {
        userId: session.id,
        save: body.data.saveForReview,
        includeNotebook: body.data.includeNotebook,
        now: new Date().toISOString(),
        timeZone,
      });
      if (!next) return NextResponse.json({ error: "Not found" }, { status: 404 });
      await store.upsertStat(next);
      return NextResponse.json({ ok: true, savedForReview: Boolean(next.savedForReview), savedInNotebook: savedInNotebook(next), nextReviewAt: next.nextReviewAt });
    }
    if (body.data.mastered === undefined && body.data.favorited === undefined && !body.data.remove) {
      return NextResponse.json({ error: "Choose an action" }, { status: 400 });
    }
    const patch = body.data.remove
      ? { wrongCount: 0, mastered: true, favorited: false, savedForReview: false, nextReviewAt: null }
      : {
          ...(body.data.mastered !== undefined ? { mastered: body.data.mastered, ...(body.data.mastered ? { nextReviewAt: null } : {}) } : {}),
          ...(body.data.favorited !== undefined ? { favorited: body.data.favorited } : {}),
        };
    try {
      const stat = await store.updateReviewStat(session.id, body.data.questionId, patch);
      if (!stat) return NextResponse.json({ error: "Not found" }, { status: 404 });
      return NextResponse.json({ ok: true, stat: toClientStat(stat) });
    } catch (error) {
      console.error("Could not update wrong-answer record", error);
      return NextResponse.json({ error: "Could not update this question. Please try again." }, { status: 500 });
    }
  };
  return store.learningTransaction(session.id, update);
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const url = new URL(req.url);
  const requested = url.searchParams.get("state");
  const account = url.searchParams.get("account");
  if (account && account !== session.id) return NextResponse.json({ error: "Account changed. Reload your notebook." }, { status: 409 });
  if (productionStateBlocked(requested)) return NextResponse.json({ error: "State not available" }, { status: 404 });
  const state = isFreeState(requested) ? requested : requested === "CA" || requested === "HI" || requested === "NY" || requested === "PA" || requested === "LA" || requested === "CT" || requested === "NC" || requested === "IN" ? requested : "AZ";
  const zone = url.searchParams.get("timeZone");
  const timeZone = zone && zone.length < 80 ? zone : DEFAULT_STUDY_TIME_ZONE;
  const store = await getStore();
  const statsForState = async () => (await store.listStats(session.id)).filter(stat => stat.state === state);
  const attempt = url.searchParams.get("attempt");
  if (attempt) {
    const [stats, exams, plan] = await Promise.all([statsForState(), store.listExams(session.id), store.getStudyPlan(session.id, state)]);
    const recent = recentCaExams(exams, savedPracticeChecks(plan?.document), stats, state).find(item => item.id === attempt);
    return NextResponse.json({ state, recent: recent ? [recent] : [] }, { headers: { "Cache-Control": "private, no-store" } });
  }
  const stats = await statsForState();
  const now = Date.now();
  const mistakes = stats.filter((s) => (!s.mastered && (s.wrongCount > 0 || savedInNotebook(s))) ||
    ((s.wrongCount > 0 || savedInNotebook(s) || s.favorited) && needsReview(s)));
  const summary = { state, accountId: session.id, studyDay: localDate(new Date(now).toISOString(), timeZone),
    dueCount: mistakes.filter((s) => isDue(s, now)).length };
  if (url.searchParams.get("summary") === "1") {
    return NextResponse.json(summary, { headers: { "Cache-Control": "private, no-store" } });
  }
  mistakes.sort((a, b) => compareMistakes(a, b, now));
  const favorites = stats.filter((stat) => stat.favorited).sort((a, b) => compareMistakes(a, b, now));
  const records = url.searchParams.get("view") === "favorites" ? favorites : mistakes;
  const promptQuestions = records.slice(0, 80).flatMap((stat) => {
    const question = questionByBankId(stat.questionId);
    return question && question.state === state ? [question] : [];
  });
  const showPaidPrompts = promptQuestions.some(question => !question.is_free) && await hasStatePro(session.id, state);
  const prompts = promptQuestions.map((question) => {
    return {
      questionId: question.question_id,
      question_text: question.is_free || showPaidPrompts ? question.question_text : "",
      topic: question.topic,
      study_topic: question.study_topic,
      is_free: question.is_free,
      state: question.state,
      concept_ids: question.concept_ids,
    };
  });
  const deliverable = prompts.filter(prompt => prompt.question_text);
  const deliveryToken = deliverable.length
    ? await signPractice({ sub: session.id, state, ids: deliverable.map((item) => item.questionId), seed: 0, pv: 2, practice: true, revealed: false, purpose: "delivery" })
    : "";
  return NextResponse.json({
    ...summary,
    mistakes: mistakes.map(toClientStat),
    prompts,
    deliveryToken,
    savedReviewIds: stats.filter(stat => stat.savedForReview && !stat.mastered).map(stat => stat.questionId),
    truncated: records.length > prompts.length,
    favorites: favorites.map(toClientStat),
  }, { headers: { "Cache-Control": "private, no-store" } });
}

function toClientStat(s: QuestionStat) {
  const { userId: _owner, ...rest } = s;
  return isFreeState(s.state) ? { ...rest, chapter: questionById(s.questionId)?.study_topic || s.chapter } : rest;
}

function needsReview(stat: QuestionStat) {
  const event = editorialUpdateByQuestion.get(stat.questionId);
  return Boolean(event && needsUpdatedReview(event, stat));
}
