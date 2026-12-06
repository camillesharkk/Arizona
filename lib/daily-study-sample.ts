import "server-only";

import { caCards } from "@/data/ca-cards";
import { hiCards } from "@/data/hi-cards";
import { packFor } from "@/lib/prep-pack";
import { questionByBankId } from "@/lib/practice-draw";
import { isActiveQuestion } from "@/lib/question-status";
import { fixedStudyCardSample, toPublicRuleCards } from "@/lib/study-card-access";
import { publicStudyCards } from "@/lib/study-cards";
import type { Question, StateCode } from "@/lib/types";

const sampleQuestionIds: Record<StateCode, string> = {
  AZ: "az-007", CA: "ca-007", HI: "hi-001", NY: "ny-053", PA: "pa-012",
  LA: "la-004", CT: "ct-033", NC: "nc-001", IN: "in-001", AR: "ar-001",
  CO: "co-005", IL: "il-005", ME: "me-001", MD: "md-006", MO: "mo-007",
  MT: "mt-003", NE: "ne-001", NV: "nv-003", NJ: "nj-001", NM: "nm-002",
  OH: "oh-002", OR: "or-004", UT: "ut-001", VT: "vt-001", WI: "wi-001",
  WY: "wy-004", RI: "ri-002", TX: "tx-003",
};

export type DailySampleQuestion = Pick<Question,
  "question_id" | "version" | "question_text" | "option_a" | "option_b" | "option_c" | "option_d" |
  "correct_option" | "explanation" | "option_feedback" | "source_id" | "source_reference" | "last_verified_at">;

export function dailyStudySample(state: StateCode) {
  const cards = state === "AZ"
    ? publicStudyCards(false).filter(card => !card.locked && !card.pending)
    : toPublicRuleCards(state === "CA" ? caCards : state === "HI" ? hiCards : packFor(state)?.cards ?? []);
  const selected = fixedStudyCardSample(state, cards)[0];
  const card = selected ? { ...selected, category: selected.topic } : undefined;
  const item = questionByBankId(sampleQuestionIds[state]);
  if (!item || item.state !== state || !item.is_free || !isActiveQuestion(item)) return { card, question: undefined };
  const question: DailySampleQuestion = {
    question_id: item.question_id, version: item.version, question_text: item.question_text,
    option_a: item.option_a, option_b: item.option_b, option_c: item.option_c, option_d: item.option_d,
    correct_option: item.correct_option, explanation: item.explanation, option_feedback: item.option_feedback,
    source_id: item.source_id, source_reference: item.source_reference, last_verified_at: item.last_verified_at,
  };
  return { card, question };
}
