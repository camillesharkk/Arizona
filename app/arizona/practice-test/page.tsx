import { AccessLoading } from "@/components/AccessLoading";
import { MemberCopy } from "@/components/MemberCopy";
import Link from "next/link";
import { Suspense } from "react";
import { examConfig, officialExam } from "@/data/exam-config";
import { PracticeQuestionContent } from "@/components/PracticeQuestionContent";
import { StatePracticeLaunch } from "@/components/StatePracticeLaunch";
import { PracticeOverview } from "@/components/PracticeAfterword";
import { paths } from "@/lib/paths";
import { pageMeta } from "@/lib/seo";
import { eligibleExamPool } from "@/lib/quiz";

const practicePool = eligibleExamPool();
const freeQuestions = practicePool.filter((question) => question.is_free);
const publicSampleIds = ["az-001", "az-007", "az-012", "az-016", "az-024", "az-029"];

export const metadata = pageMeta({
  title: "Arizona Notary Practice Test | Exam Questions & Answers",
  description: `Prepare for the Arizona notary exam with practice questions and explanations. Use ${freeQuestions.length} free questions for Quick 10 and topic practice, or try the timed Full ${examConfig.questionCount}. Read free worked answers with official sources.`,
  path: paths.practice,
});

export default function PracticeTestPage() {
  const oldBankSamples = ["commission", "identification", "acknowledgments", "jurats", "seals-fees", "prohibited-acts"]
    .flatMap(topic => freeQuestions.filter(question => question.topic === topic).slice(0, 1));
  const existing = publicSampleIds.flatMap(id => freeQuestions.filter(question => question.question_id === id));
  const samples = [...new Map([...existing, ...oldBankSamples].map(question => [question.question_id, question])).values()]
    .map(question => ({
      question_id: question.question_id, state: question.state, version: question.version,
      source_id: question.source_id, source_reference: question.source_reference, last_verified_at: question.last_verified_at,
      question_text: question.question_text,
      options: { A: question.option_a, B: question.option_b, C: question.option_c, D: question.option_d },
      correct: question.correct_option, explanation: question.explanation, optionFeedback: question.option_feedback,
      moreHref: paths.topic(question.topic),
    }));
  return (
    <main className="wrap hero" data-public-practice>
      <p className="kicker">Practice Test</p>
      <h1>{`${examConfig.state} Notary Practice Test`}</h1>
      <p>
        Try Quick 10 or practice one topic for feedback as you answer. Use Full {examConfig.questionCount} for a timed practice exam with a score and explanations after you submit.
      </p>
      <p>
        <MemberCopy member={<>Your Pro access includes all {practicePool.length} questions and additional full practice exams.</>}>
          Quick 10 and topic practice draw from {freeQuestions.length} free questions. One introductory Full {examConfig.questionCount} can include Pro questions. Pro adds the other {practicePool.length - freeQuestions.length} questions and additional full attempts.
        </MemberCopy>
      </p>
      <PracticeOverview>
          Full {examConfig.questionCount} gives you {examConfig.timeLimitMinutes} minutes. Our practice target is {examConfig.passingScorePercent}%.
          After submitting, review the explanations for the questions you missed.{" "}
          <a href={officialExam.noticeUrl}>Arizona Secretary of State exam notice</a>, checked November 27, 2026.
      </PracticeOverview>
      <Suspense fallback={<div data-practice-loading="launcher"><AccessLoading detail="Checking access before opening practice." /></div>}>
        <StatePracticeLaunch />
      </Suspense>
      <PracticeQuestionContent code="AZ" samples={samples}>
        <p>A.R.S. § 41-270 permits the Secretary of State to require an exam. The SOS notice checked {officialExam.checkedOn} lists {officialExam.questionCount} questions.</p>
      </PracticeQuestionContent>
      <p style={{ marginTop: 24 }}>
        <Link href={paths.study}>Study Guide</Link>
        {" · "}
        <Link href={paths.examPrep}>Exam preparation plan</Link>
        {" · "}
        <Link href={paths.guidesIndex}>Exam guides</Link>
        {" · "}
        <MemberCopy member={<Link href={paths.daily}>Continue in Daily Study</Link>}><Link href={paths.pricing}>What Pro adds</Link></MemberCopy>
      </p>
    </main>
  );
}
