import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, getSessionAccount } from "@/lib/session";
import { canAccessQuestion, getArizonaEntitlement, hasStatePro, indianaEntitlement } from "@/lib/entitlements";
import { recordProUsage } from "@/lib/commerce/usage";
import { historicalAzQuestions } from "@/data/questions";
import { publishedCaQuestions } from "@/data/ca-questions";
import { publishedHiQuestions } from "@/data/hi-questions";
import { ctProCovers, accountProExpiry, hasLifetimePro } from "@/lib/account-pro";
import { isFreeState } from "@/lib/free-state-catalog";
import { packFor } from "@/lib/prep-pack";
import { serverQuestionById as questionById } from "@/lib/server-questions";
import { hiFullExamCount, packFullExamCounts } from "@/lib/entitlements";
import { saveCaExamCheck } from "@/lib/ca-daily";
import { recordExam, recordQuestionAnswer } from "@/lib/progress";
import { resolveQuestionVersion } from "@/lib/question-version";
import { getStore } from "@/lib/store";
import { productionStateBlocked } from "@/lib/state-release";
import { readPractice } from "@/lib/practice-token";
import { savePackFullSubmission } from "@/lib/ny-full-submission";
import type { ExamRow, QuestionStat, UserRow } from "@/lib/store/types";
import { stateProCovers, stateProExpiry } from "@/lib/state-pro";

const answerSchema = z.object({
  questionId: z.string(),
  questionVersion: z.number().int().positive().optional(),
  selected: z.enum(["A", "B", "C", "D"]),
  attemptId: z.string().min(8).max(80).optional(),
  review: z.boolean().optional(),
  state: z.enum(["AZ", "CA", "HI", "NY", "PA", "LA", "CT", "NC", "IN", "AR", "CO", "IL", "ME", "MD", "MO", "MT", "NE", "NV", "NJ", "NM", "OH", "OR", "UT", "VT", "WI", "WY", "RI", "TX"]).optional(),
  timeZone: z.string().max(80).optional(),
  token: z.string().max(8000).optional(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (body?.kind === "ny-full" || body?.kind === "pack-full") {
    const state = body.kind === "ny-full" ? "NY" : body.state;
    if (state !== "AZ" && state !== "CA" && state !== "HI" && !packFor(state)) return NextResponse.json({ error: "Invalid state" }, { status: 400 });
    if (productionStateBlocked(state)) return NextResponse.json({ error: "State not available" }, { status: 404 });
    const full = z.object({
      examId: z.string().uuid(),
      questions: z.array(z.object({ questionId: z.string(), questionVersion: z.number().int().positive(), selected: z.enum(["A", "B", "C", "D"]).optional(), attemptId: z.string().min(8).max(80).optional() })).min(1).max(80),
      seed: z.number().int().min(0).max(1000000000).optional(),
      unscoredIds: z.array(z.string()).max(5).optional(),
      timeZone: z.string().max(80).optional(),
      accountId: z.string().min(1).optional(),
      finishedAt: z.string().datetime().optional(),
    }).safeParse(body);
    if (!full.success) return NextResponse.json({ error: "Invalid exam" }, { status: 400 });
    if (full.data.accountId && full.data.accountId !== session.id) return NextResponse.json({ error: "Account changed" }, { status: 409 });
    try {
      const { proUsage, ...result } = await savePackFullSubmission(await getStore(), session.id, { ...full.data, state });
      // Commerce uses its existing client after the learning transaction has committed.
      if (proUsage) await recordProUsage(session.id, proUsage.featureCode, proUsage, state);
      return NextResponse.json(result);
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      if (code === "practice_unavailable") return NextResponse.json({ error: "Choose Quick 10 or topic practice for this state", code }, { status: 403 });
      if (code === "pro_required") return NextResponse.json({ error: "Indiana Pro required" }, { status: 402 });
      if (code === "full_trial_used") return NextResponse.json({ error: "The free full practice for this state is already used" }, { status: 402 });
      if (code === "question_updated") return NextResponse.json({ error: "Question updated; reload before answering", code }, { status: 409 });
      if (code === "legacy_attempts_required") return NextResponse.json({ error: "Restore the original saved sitting to finish saving this earlier practice", code }, { status: 409 });
      if (code === "invalid_exam") return NextResponse.json({ error: "Invalid exam" }, { status: 400 });
      throw error;
    }
  }
  if (body?.kind === "exam") {
    const exam = z
      .object({
        mode: z.string(),
        score: z.number(),
        correctCount: z.number(),
        total: z.number(),
        examId: z.string().uuid().optional(),
        state: z.enum(["AZ", "CA", "HI", "NY", "PA", "LA", "CT", "NC", "IN", "AR", "CO", "IL", "ME", "MD", "MO", "MT", "NE", "NV", "NJ", "NM", "OH", "OR", "UT", "VT", "WI", "WY", "RI", "TX"]).optional(),
        wrongIds: z.array(z.string().max(80)).max(80).optional(),
        skipped: z.number().int().min(0).max(80).optional(),
        timeZone: z.string().max(80).optional(),
      })
      .safeParse(body);
    if (!exam.success) return NextResponse.json({ error: "Invalid exam" }, { status: 400 });
    if (productionStateBlocked(exam.data.state) || productionStateBlocked(exam.data.mode.split("-")[0].toUpperCase())) return NextResponse.json({ error: "State not available" }, { status: 404 });
    const store = await getStore();
    const california = exam.data.state === "CA";
    const hawaii = exam.data.state === "HI";
    const packState = isFreeState(exam.data.state) ? exam.data.state : exam.data.state === "NY" || exam.data.state === "PA" || exam.data.state === "LA" || exam.data.state === "CT" || exam.data.state === "NC" || exam.data.state === "IN" ? exam.data.state : null;
    if (exam.data.mode === "full" || exam.data.mode.endsWith("-full")) {
      return NextResponse.json({ error: "Submit the complete sitting for server grading" }, { status: 400 });
    }
    if ((california || hawaii || packState) && exam.data.examId && exam.data.wrongIds) {
      await saveCaExamCheck(session.id, exam.data.examId, {
        wrongIds: exam.data.wrongIds,
        skipped: exam.data.skipped ?? 0,
      }, packState || (hawaii ? "HI" : "CA"));
    }
    if (exam.data.examId) {
      const existing = (await store.listExams(session.id)).some((row) => row.id === exam.data.examId);
      if (existing) return NextResponse.json({ ok: true, duplicate: true });
    }
    const inserted = await recordExam({
      mode: california ? `ca-${exam.data.mode}` : hawaii ? `hi-${exam.data.mode}` : packState ? `${packState.toLowerCase()}-${exam.data.mode}` : exam.data.mode,
      score: exam.data.score,
      correctCount: exam.data.correctCount,
      total: exam.data.total,
      examId: exam.data.examId,
      userId: session.id,
      updateBest: !california && !hawaii && !packState,
    });
    if (!inserted) return NextResponse.json({ ok: true, duplicate: true });
    return NextResponse.json({ ok: true });
  }
  const parsed = answerSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid answer" }, { status: 400 });
  const current = [...historicalAzQuestions(), ...publishedCaQuestions(), ...publishedHiQuestions(), questionById(parsed.data.questionId)].find((x) => x && x.question_id === parsed.data.questionId);
  if (!current) return NextResponse.json({ error: "Unknown question" }, { status: 404 });
  if (productionStateBlocked(current.state)) return NextResponse.json({ error: "State not available" }, { status: 404 });
  if (parsed.data.state ? parsed.data.state !== current.state : current.state !== "AZ") {
    return NextResponse.json({ error: "Question is not in this state" }, { status: 400 });
  }
  if (!(await canAccessQuestion(session.id, current))) return NextResponse.json({ error: "Pro required" }, { status: 402 });
  const q = resolveQuestionVersion(current, parsed.data.questionVersion ?? 1);
  if (!q) return NextResponse.json({ error: "This question version is unavailable. Your earlier answers remain saved.", code: "question_updated" }, { status: 409 });
  const correct = parsed.data.selected === q.correct_option;
  const claims = parsed.data.token ? await readPractice(parsed.data.token) : null;
  if (claims?.dailyStudy && !await hasStatePro(session.id, current.state)) {
    return NextResponse.json({ error: "Pro required for Daily Study." }, { status: 402, headers: { "Cache-Control": "private, no-store" } });
  }
  const covered = Boolean(claims && claims.purpose === "sitting" && claims.sub === session.id && claims.ids.includes(q.question_id));
  const stat = await recordQuestionAnswer({
    userId: session.id,
    questionId: q.question_id,
    questionVersion: q.version,
    selected: parsed.data.selected,
    correct,
    review: parsed.data.review,
    attemptId: parsed.data.attemptId,
    timeZone: parsed.data.timeZone,
  });
  const revealed = covered ? { correct } : {};
  if (!stat) return NextResponse.json({ ok: true, duplicate: true, ...revealed });
  if (!q.is_free) {
    await recordProUsage(session.id, "pro_question", undefined, q.state);
  }
  return NextResponse.json({ ok: true, ...revealed, stat: toClientStat(stat) });
}

export async function GET(req: Request) {
  if (productionStateBlocked(new URL(req.url).searchParams.get("state"))) return NextResponse.json({ error: "State not available" }, { status: 404 });
  const authenticated = await getSessionAccount();
  if (!authenticated) return NextResponse.json({ error: "Sign in required" }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  const { session, account: user } = authenticated;
  const store = await getStore();
  const [stats, exams, entitlements] = await Promise.all([
    store.listStats(session.id),
    store.listExams(session.id),
    store.listEntitlements(session.id),
  ]);
  const arizonaPro = stateProCovers(entitlements, "AZ");
  const lifetimePro = hasLifetimePro(entitlements);
  const expiry = stateProExpiry(entitlements, "AZ");
  const ncPro = stateProCovers(entitlements, "NC");
  return NextResponse.json({
    stats: stats.filter(stat => !productionStateBlocked(stat.state)).map(toClientStat),
    exams: exams.filter(exam => !productionStateBlocked(exam.mode.split("-")[0].toUpperCase())).map(toClientExam),
    user: toClientUser(user, arizonaPro, lifetimePro ? null : (expiry?.toISOString() ?? user.planExpiresAt)),
    lifetimePro,
    arizonaPro,
    californiaPro: arizonaPro,
    hawaiiPro: arizonaPro,
    ncPro,
    connecticutPro: ctProCovers(entitlements),
    connecticutProExpiresAt: ctProCovers(entitlements) ? accountProExpiry(entitlements, new Date(), "CT")?.toISOString() ?? null : null,
    ncPlanExpiresAt: stateProExpiry(entitlements, "NC")?.toISOString() ?? null,
    indianaPro: Boolean(indianaEntitlement(entitlements)),
    indianaProExpiresAt: indianaEntitlement(entitlements)?.expiresAt ?? null,
    advancedAnalytics: arizonaPro,
  }, { headers: { "Cache-Control": "private, no-store" } });
}

function toClientUser(user: UserRow, arizonaPro: boolean, planExpiresAt: string | null) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    emailVerified: user.emailVerified,
    plan: arizonaPro ? "pro" : "free",
    planStatus: user.planStatus,
    planExpiresAt,
    emailDaily: user.emailDaily,
    emailWeekly: user.emailWeekly,
    emailExam: user.emailExam,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
    lastStudyAt: user.lastStudyAt,
    streakDays: user.streakDays,
    lastStudyDate: user.lastStudyDate,
    bestScore: user.bestScore,
    examDate: user.examDate,
  };
}

function toClientStat(stat: QuestionStat) {
  const { userId: _owner, ...rest } = stat;
  return isFreeState(stat.state) ? { ...rest, chapter: questionById(stat.questionId)?.study_topic || stat.chapter } : rest;
}

function toClientExam(exam: ExamRow) {
  const { userId: _owner, ...rest } = exam;
  return rest;
}
