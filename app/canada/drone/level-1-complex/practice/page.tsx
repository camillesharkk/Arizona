import Link from "next/link";
import { canadaDroneExam as exam } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";
import { getPracticeQuestions, officialComplexExam } from "@/lib/canada-drone-practice";
import { PracticeForm } from "./practice-form";
import styles from "./practice.module.css";

export const metadata = pageMeta({
  title: "Canada Drone Level 1 Complex Practice Test | Free Quick 10",
  description: "Try 10 original Level 1 Complex drone exam practice questions. See your score and source-linked explanations. Free and untimed.",
  path: exam.paths.practice,
});

export default function CanadaDroneLevelOnePractice() {
  const questions = getPracticeQuestions();

  return (
    <main className={`wrap hero ${styles.practice}`} data-canada-drone-practice>
      <Link href={exam.paths.home}>Back to Level 1 Complex exam prep</Link>
      <header>
        <p className="kicker">Canada · Drone pilot exam prep</p>
        <h1>Level 1 Complex Practice Test</h1>
        <p className={styles.intro}>
          Try 10 original, untimed questions for free. Choose one answer per question, then submit for your score and
          explanations. This preview shows the result for the current attempt and has no result history.
        </p>
        <p className={styles.intro}>
          The official exam has {exam.questions} multiple-choice questions, a {exam.minutes}-minute time limit and an{" "}
          {exam.passPercent}% passing score. This independent practice preview covers selected concepts for study.{" "}
          <a href={officialComplexExam.url}>See the Transport Canada exam details</a>.
        </p>
      </header>
      <PracticeForm questions={questions} practicePath={exam.paths.practice} />
    </main>
  );
}
