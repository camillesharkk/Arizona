import { brandedTitle } from "@/lib/brand";
import { AccessLoading } from "@/components/AccessLoading";
import { PracticeQuestionContent } from "@/components/PracticeQuestionContent";
import { MemberCopy } from "@/components/MemberCopy";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PracticeOverview } from "@/components/PracticeAfterword";
import { StatePracticeLaunch } from "@/components/StatePracticeLaunch";
import { activeCaQuestions, caQuestionCounts } from "@/data/ca-questions";
import { CA_EXAM, areaLabel, caPaths } from "@/lib/ca-site";
import { caStudyTopics } from "@/lib/ca-topics";
import { canonicalUrl } from "@/lib/site";
import Link from "next/link";

const counts = caQuestionCounts();

export const metadata: Metadata = {
  title: { absolute: brandedTitle("California Notary Practice Test | Sample Questions & Answers") },
  description: "Check 10 California notary questions or take a 45-question, 60-minute practice exam. Forty items are scored. Read free sample answers and official sources.",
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
      moreHref: `${caPaths.practice}?mode=practice&area=${encodeURIComponent(topic.id)}`,
    }];
  });
  return (
    <main className="wrap hero" data-public-practice>
      <p className="kicker">Practice Test</p>
      <h1><MemberCopy member={<>California Notary Practice Test — Quick 10 & Full 45</>}>California Notary Practice Test — Free Quick 10 & Full 45</MemberCopy></h1>
      <p>
        <strong>
          The practice bank has {counts.published} questions. {counts.free}<MemberCopy member={<> are available to all learners. Each Full 45 draws </>}> are free. Each Full 45 draws </MemberCopy>{CA_EXAM.questionCount} questions, scores {CA_EXAM.scoredCount}, and allows {CA_EXAM.timeLimitMinutes} minutes.
        </strong>{" "}<MemberCopy member={<>
        Quick 10 is available and shows each explanation immediately. CPS HR administers the closed-book exam.
      </>}>
        Quick 10 is free and shows each explanation immediately. CPS HR administers the closed-book exam.
      </MemberCopy></p>
      <PracticeOverview>Quick 10 uses {CA_EXAM.studyCutoff} of 10 to recommend the next study step. Full 45 shows explanations after you submit.</PracticeOverview>
      <Suspense fallback={<div data-practice-loading="launcher"><AccessLoading detail="Checking access before opening practice." /></div>}>
        <StatePracticeLaunch stateCode="CA" />
      </Suspense>
      {counts.free === counts.published && <p>
        Every California question is available for free. A free account keeps wrong answers and favorites synced across devices. Try a Daily Study sample or unlock a personalized plan with Pro. Pro adds repeat Full 45 practice after the included sitting and a higher AI Tutor allowance. <Link href={caPaths.mistakes}>Review wrong answers</Link>
      </p>}
      <PracticeQuestionContent code="CA"
        samples={samples}
        links={[
          { href: caPaths.study, label: "Study Guide" },
          { href: caPaths.pricing, label: "Pro" },
        ]}
      >
        <details className="card">
          <summary>California scored questions by exam area</summary>
          <p>CPS HR requires a scaled score of 70 on the closed-book exam.</p>
          <ul>{CA_EXAM.quotas.map(quota => <li key={quota.area}>{areaLabel(quota.area)}: {counts.areas[quota.area]} published, {quota.count} scored on a full exam</li>)}</ul>
        </details>
      </PracticeQuestionContent>
    </main>
  );
}
