import Link from "next/link";
import { IN_OFFICIAL_EXAM, inPaths } from "@/lib/in-site";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Indiana Notary Exam Passing Score and Retakes", description: "See Indiana’s official 24-of-30 passing score, 24-hour retake wait and Learner Hub status checks.", path: inPaths.passingScore });

export default function Page() {
  const { passingCorrect, questionCount, source } = IN_OFFICIAL_EXAM;
  return <main className="wrap hero">
    <h1>Indiana Notary Exam Passing Score</h1>
    <p>Pass the official Indiana exam with at least <strong>{passingCorrect} correct answers out of {questionCount}</strong> (80%). See the <a href={`${source}#page=8`}>Secretary of State’s published passing standard</a>.</p>
    <p>The May 2026 state FAQ was reviewed November 13 and rechecked November 27 and December 3, 2026.</p>
    <section className="card"><h2>If you did not pass</h2>
      <p>Wait 24 hours. The state FAQ allows unlimited attempts and says an email arrives when the exam reopens. Return to Learner Hub to try again.</p>
      <p><a href={`${source}#page=6`}>Official retake instructions</a></p>
    </section>
    <section className="card"><h2>Where to check your result</h2>
      <p>Use the Exams tab to confirm your official status. After appointment, use My Commission for your official certificate.</p>
      <p><a href={`${source}#page=7`}>Official status instructions</a> · <Link href={inPaths.examGuide}>Exam and course guide</Link></p>
    </section>
    <section><h2>Using practice scores</h2><p>Scores from this site are study feedback. Revisit chapter explanations for the questions you missed before trying another practice session.</p>
      <p><Link href={inPaths.practice}>Indiana practice options</Link></p>
    </section>
  </main>;
}
