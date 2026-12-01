import "server-only";

import { additionalPublicReferences, arizonaTopicVersions, questionPageVersions } from "@/data/public-question-approvals";
import { resolveAnswerEvidence } from "@/lib/answer-evidence";
import { caPaths } from "@/lib/ca-site";
import { hiPaths } from "@/lib/hi-site";
import { paths as azPaths } from "@/lib/paths";
import { questionByBankId } from "@/lib/practice-draw";
import { packFor } from "@/lib/prep-pack";
import { isActiveQuestion } from "@/lib/question-status";
import type { StateCode, TopicId } from "@/lib/types";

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
  AR: "commissioning, identification, copy certification, journals, and stamps",
  CA: "commission qualifications, acknowledgments, identification, journals, and immigration advertising",
  CO: "commissioning, acknowledgments, identification, stamps, and journals",
  CT: "commissioning, identification, acknowledgments, copy certification, and conflicts",
  HI: "commission qualifications, client identification, oaths, stamps, and journals",
  IL: "commissioning, identification, jurats, journals, and conflicts",
  IN: "commission eligibility, jurats, acknowledgments, certificates, and seals",
  LA: "commission eligibility, bonds, parish rules, authentic acts, and mandates",
  ME: "commissioning, conflicts, journals, identification, and copy certification",
  MD: "commissioning, conflicts, identification, journals, and fees",
  MT: "commissioning, identification, journal privacy, stamp security, and acknowledgments",
  NE: "commission eligibility, relatives, seals, identification, and venue",
  NV: "personal appearance, when authority begins, family conflicts, records, and certificates",
  NJ: "commissioning, the county oath, conflicts, identification, and copy certification",
  NY: "appointment, exam exemptions, fees, journals, and electronic notarization",
  NC: "identification, acknowledgments, certificates, conflicts, and fees",
  PA: "commission eligibility, education, identification, notarial acts, and journals",
  TX: "education, appointment, personal appearance, oaths, and seals",
  UT: "commissioning, jurats, copy certification, journals, and remote notarization",
  VT: "commissioning, exemptions, identification, certificates, and remote authority",
  WY: "commissioning, stamps, acknowledgments, remote notarization, and fees",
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

function approvedSamples(state: StateCode, versions: Record<string, number>, topicFilter?: TopicId) {
  const pack = packFor(state);
  const paths = pack?.paths ?? (state === "CA" ? caPaths : state === "HI" ? hiPaths : azPaths);
  return Object.entries(versions).flatMap(([id, version]) => {
    const q = questionByBankId(id);
    if (!q || q.state !== state || !q.is_free || q.version !== version || !isActiveQuestion(q) ||
      q.scenario_text || (topicFilter && q.topic !== topicFilter) || !q.last_verified_at || !q.option_feedback) return [];
    const reference = publicReferences[id] ?? additionalPublicReferences[id] ?? q.source_reference;
    if (!resolveAnswerEvidence({ ...q, source_reference: reference }).href) return [];
    const studyId = q.study_topic ?? q.topic;
    const topic = pack?.topics.find(topic => topic.id === studyId);

    return [{
      question_id: q.question_id,
      state: q.state,
      version: q.version,
      question_text: q.question_text,
      options: Object.fromEntries(Object.entries({
        A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d,
      }).filter(([, text]) => text.trim())),
      correct: q.correct_option,
      explanation: q.explanation,
      optionFeedback: q.option_feedback,
      source_id: q.source_id,
      source_reference: reference,
      last_verified_at: q.last_verified_at,
      moreHref: `${paths.practice}?mode=practice&area=${encodeURIComponent(studyId)}`,
      guideHref: topic ? `${paths.study}#${encodeURIComponent(topic.id)}` : undefined,
      cardsHref: `${paths.studyCards}?topic=${encodeURIComponent(studyId)}`,
    }];
  });
}

export function publicPracticeSamples(state: keyof typeof publicPracticeSampleVersions) {
  return approvedSamples(state, publicPracticeSampleVersions[state]);
}

export function publicQuestionPageSamples(state: keyof typeof publicQuestionPageTopics) {
  if (Object.hasOwn(questionPageVersions, state)) {
    return approvedSamples(state, questionPageVersions[state as keyof typeof questionPageVersions]);
  }
  return publicPracticeSamples(state as keyof typeof publicPracticeSampleVersions);
}

export function publicArizonaTopicSamples(topic: TopicId) {
  return approvedSamples("AZ", arizonaTopicVersions, topic);
}
