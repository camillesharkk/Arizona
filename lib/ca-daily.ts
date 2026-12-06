import { isFreeState } from "./free-state-catalog";
import type { StateCode } from "./types";
import { savedPracticeChecks } from "@/lib/ca-daily-shape";
import { dailyStudyView } from "@/lib/daily-study";
import { getStore } from "@/lib/store";

export async function saveCaExamCheck(userId: string, examId: string, input: { wrongIds: string[]; skipped: number }, state: StateCode = "CA") {
  const store = await getStore();
  const save = async () => {
    const row = await store.getStudyPlan(userId, state);
    const raw = row?.document && typeof row.document === "object" ? { ...(row.document as Record<string, unknown>) } : {};
    const checks = savedPracticeChecks(raw);
    const prev = checks[examId];
    if (prev) return;
    checks[examId] = { wrong: input.wrongIds.length, skipped: input.skipped, wrongIds: input.wrongIds };
    await store.saveStudyPlan({ userId, state, document: { ...raw, checks } });
  };
  return (isFreeState(state) || ["NY", "PA", "LA", "CT", "NC", "IN"].includes(state)) ? store.learningTransaction(userId, save) : save();
}

export async function caDailyView(userId: string, timeZoneHint?: string, now = new Date().toISOString()) {
  return dailyStudyView(userId, timeZoneHint, now, "CA");
}
