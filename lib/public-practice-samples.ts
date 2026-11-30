import "server-only";

import { serverStateQuestions } from "@/data/full-state-server";
import { resolveAnswerEvidence } from "@/lib/answer-evidence";
import { prepPacks } from "@/lib/prep-pack";
import { isActiveQuestion } from "@/lib/question-status";

// An entry approves only this reviewed revision for public display, never a replacement.
export const publicPracticeSampleVersions = {
  NY: { "ny-051": 1, "ny-005": 1, "ny-008": 1, "ny-010": 1, "ny-011": 1 },
  NC: { "nc-001": 1, "nc-033": 1, "nc-069": 1 },
  OH: { "oh-001": 1, "oh-003": 1, "oh-004": 1, "oh-005": 1, "oh-007": 1, "oh-009": 1 },
  MO: { "mo-001": 1, "mo-005": 1, "mo-007": 1, "mo-008": 1, "mo-010": 1 },
  RI: { "ri-001": 1, "ri-003": 1, "ri-005": 1, "ri-006": 1, "ri-008": 1 },
  WI: { "wi-011": 1, "wi-004": 1, "wi-006": 1, "wi-008": 1, "wi-010": 1 },
  OR: { "or-001": 1, "or-004": 1, "or-005": 1, "or-006": 1, "or-008": 1 },
  NM: { "nm-001": 1, "nm-004": 1, "nm-006": 1, "nm-008": 1, "nm-009": 1 },
};

export const publicQuestionPageTopics = {
  MO: "commissioning, conflicts of interest, journals, fees, and remote notarization",
  RI: "commissioning, jurats, copy certification, fees, and journals",
  WI: "commissioning, bonds, acknowledgments, contact changes, and remote notarization",
  OR: "commissioning, certificates, journals, stamps, and remote notarization",
  NM: "training, stamps, journals, copy certification, and remote notarization",
};

export function hasPublicQuestionPage(code: string): code is keyof typeof publicQuestionPageTopics {
  return Object.hasOwn(publicQuestionPageTopics, code);
}

// Alternate official references and PDF pinpoints checked on 2026-11-30.
// The authored references and bank review dates stay with the original revisions.
const publicReferences: Partial<Record<string, string>> = {
  "mo-008": "Missouri Secretary of State Notary FAQ, Q12 https://s1.sos.mo.gov/business/notary/notary_faq",
  "ri-003": "Rhode Island Standards of Conduct for Notaries Public, §2(g) https://docs.sos.ri.gov/documents/BusinessServices/notary-standards-of-conduct-for-notaries-amended.pdf#page=2",
  "ri-005": "Rhode Island Standards of Conduct for Notaries Public, §4(a)(1) https://docs.sos.ri.gov/documents/BusinessServices/notary-standards-of-conduct-for-notaries-amended.pdf#page=7",
  "ri-006": "Rhode Island Department of State, Getting a Document Notarized https://www.sos.ri.gov/Divisions/NotaryPublic/GettingDocumentNotarized",
  "ri-008": "Rhode Island Standards of Conduct for Notaries Public, §3(e) https://docs.sos.ri.gov/documents/BusinessServices/notary-standards-of-conduct-for-notaries-amended.pdf#page=4",
  "wi-011": "Wisconsin DFI Notary Handbook, I.B.1 https://dfi.wi.gov/Documents/ConsumerServices/NotaryPublic/NotaryHandbook.pdf#page=4",
  "wi-004": "Wisconsin DFI Notary Handbook, I.B.4 https://dfi.wi.gov/Documents/ConsumerServices/NotaryPublic/NotaryHandbook.pdf#page=5",
  "wi-006": "Wisconsin DFI Notary Handbook, III.C.4 https://dfi.wi.gov/Documents/ConsumerServices/NotaryPublic/NotaryHandbook.pdf#page=16",
  "wi-008": "Wisconsin DFI Notary Handbook, I.B.9 https://dfi.wi.gov/Documents/ConsumerServices/NotaryPublic/NotaryHandbook.pdf#page=6",
  "nm-008": "New Mexico Notary Handbook, Copy certifications, p. 8 https://www.sos.nm.gov/wp-content/uploads/2023/10/Notary-Handbook-100223.pdf#page=8",
};

export function publicPracticeSamples(state: keyof typeof publicPracticeSampleVersions) {
  const pack = prepPacks[state];
  const approved = Object.entries(publicPracticeSampleVersions[state]);
  const questions = hasPublicQuestionPage(state) ? serverStateQuestions(state) : pack.questions();
  const bank = new Map(questions.map(question => [question.question_id, question]));
  return approved.flatMap(([id, version]) => {
    const q = bank.get(id);
    if (!q || q.state !== state || !q.is_free || q.version !== version || !isActiveQuestion(q) ||
      !q.last_verified_at || !q.option_feedback || !q.study_topic) return [];
    const reference = publicReferences[id] ?? q.source_reference;
    if (!resolveAnswerEvidence({ ...q, source_reference: reference }).href) return [];
    const topic = pack.topics.find(topic => topic.id === q.study_topic);

    return [{
      question_id: q.question_id,
      state: q.state,
      version: q.version,
      question_text: q.question_text,
      options: { A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d },
      correct: q.correct_option,
      explanation: q.explanation,
      optionFeedback: q.option_feedback,
      source_id: q.source_id,
      source_reference: reference,
      last_verified_at: q.last_verified_at,
      moreHref: `${pack.paths.practice}?mode=practice&area=${encodeURIComponent(q.study_topic)}`,
      guideHref: topic ? `${pack.paths.study}#${encodeURIComponent(topic.id)}` : undefined,
      cardsHref: `${pack.paths.studyCards}?topic=${encodeURIComponent(q.study_topic)}`,
    }];
  });
}
