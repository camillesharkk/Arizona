import Link from "next/link";
import { canadaDroneExam as exam } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";
import { getPracticeQuestions } from "@/lib/canada-drone-practice";

export const metadata = pageMeta({ title: "Level 1 Complex Mock Exam",
  description: "See the official exam format and available Canada drone practice while the timed mock is being prepared.", path: exam.paths.mock, index: false });

export default function Page() {
  const count = getPracticeQuestions().length;
  return <main className="wrap hero">
    <h1>Level 1 Complex mock exam</h1>
    <p className="lede">{exam.questions} questions · {exam.minutes} minutes · {exam.passPercent}% to pass on the official exam</p>
    <section className="card">
      <h2>Timed mock is unavailable</h2>
      <p>The current practice set has {count} released questions. A full mock needs a larger reviewed pool to support complete, distinct sittings.</p>
      <Link className="btn btn-primary" href={exam.paths.practice}>Open free practice</Link>
    </section>
  </main>;
}
