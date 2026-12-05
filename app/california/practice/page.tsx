import { MemberCopy } from "@/components/MemberCopy";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PracticeAfterword, PracticeOverview } from "@/components/PracticeAfterword";
import { StatePracticeLaunch } from "@/components/StatePracticeLaunch";
import { activeCaQuestions, caQuestionCounts } from "@/data/ca-questions";
import { CA_EXAM, caPaths } from "@/lib/ca-site";
import { caStudyTopics } from "@/lib/ca-topics";
import { canonicalUrl } from "@/lib/site";
import Link from "next/link";

const counts = caQuestionCounts();

export const metadata: Metadata = {
  title: { absolute: "California Notary Practice Test" },
  description: "Check 10 California notary questions or take a 45-question, 60-minute practice exam. Forty items are scored.",
  alternates: { canonical: canonicalUrl("/california/practice/") },
};

export default function Page() {
  const free = activeCaQuestions().filter((q) => q.is_free);
  const samples = caStudyTopics.slice(0, 6).flatMap((topic) => {
    const q = free.find((item) => item.study_topic === topic.id);
    if (!q) return [];
    return [{
      source_id: q.source_id,
      source_reference: q.source_reference,
      last_verified_at: q.last_verified_at,
      question_id: q.question_id,
      state: q.state,
      version: q.version,
      question_text: q.question_text,
      options: { A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d },
      correct: q.correct_option,
      explanation: q.explanation,
      moreHref: `${caPaths.questions}?topic=${topic.id}`,
    }];
  });
  return (
    <main className="wrap hero">
      <p className="kicker">Practice Test</p>
      <h1><MemberCopy member={<>California Notary Practice Test — Quick 10 & Full 45</>}>California Notary Practice Test — Free Quick 10 & Full 45</MemberCopy></h1>
      <p>
        <strong>
          The practice bank has {counts.published} questions. {counts.free}<MemberCopy member={<> are available to all learners. Each Full 45 draws </>}> are free. Each Full 45 draws </MemberCopy>{CA_EXAM.questionCount} questions, scores {CA_EXAM.scoredCount}, and allows {CA_EXAM.timeLimitMinutes} minutes.
        </strong>{" "}<MemberCopy member={<>
        Quick 10 is available and shows each explanation immediately. The official exam is a separate closed-book CPS HR test. These questions are practice, not released exam items.
      </>}>
        Quick 10 is free and shows each explanation immediately. The official exam is a separate closed-book CPS HR test. These questions are practice, not released exam items.
      </MemberCopy></p>
      <PracticeOverview>Quick 10 shows whether the answer is correct after each question. Full 45 gives you {CA_EXAM.timeLimitMinutes} minutes and hides explanations until you submit. Forty items are scored and five are unscored. The site study route uses {CA_EXAM.studyCutoff} of 10 on Quick 10. That cutoff is not the official scaled score.</PracticeOverview>
      <Suspense fallback={<p className="notice">Loading exam…</p>}>
        <StatePracticeLaunch stateCode="CA" />
      </Suspense>
      {counts.free === counts.published && <p>
        Every California question is available for free. A free account keeps wrong answers, favorites and Daily Study synced across devices. Pro adds repeat Full 45 practice after the included sitting and a higher AI Tutor allowance. <Link href={caPaths.mistakes}>Review wrong answers</Link>
      </p>}
      <PracticeAfterword
        samples={samples}
        links={[
          { href: caPaths.study, label: "Study Guide" },
          { href: caPaths.questions, label: "Question bank" },
          { href: caPaths.pricing, label: "Pro" },
        ]}
      />
    </main>
  );
}
