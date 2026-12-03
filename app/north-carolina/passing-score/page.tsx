import Link from "next/link";
import { NC_CHECKED, NC_INITIAL_REQUIREMENTS, ncOfficial } from "@/data/nc-resources";
import { ncPaths } from "@/lib/nc-site";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "North Carolina Notary Exam Passing Score", description: "Read North Carolina’s statutory 80% threshold for first-time applicants, how to confirm the course result, and what to submit after passing.", path: ncPaths.passingScore });
export default function Page() {
  return (
    <main className="wrap hero">
      <h1>North Carolina Notary Exam Passing Score</h1>
      <p>First-time traditional applicants must answer at least <strong>{NC_INITIAL_REQUIREMENTS.passingPercent}%</strong> of the approved written exam correctly under <a href={ncOfficial.courseLaw}>G.S. 10B-8(a)</a>. This subsection exempts licensed North Carolina State Bar members.</p>
      <p>Application sources reviewed {NC_CHECKED}. G.S. 10B-8 rechecked December 3, 2026.</p>
      <section className="card"><h2>Confirm the score or arrange another attempt</h2>
        <p>Ask the approved provider how it reports results and handles another attempt. The statute sets the percentage and does not specify a statewide question count, time limit or retake schedule.</p>
        <p><Link href={ncPaths.examGuide}>North Carolina course and exam guide</Link> · <a href={ncOfficial.become}>Secretary of State guidance</a></p>
      </section>
      <section className="card"><h2>Use the official course result</h2>
        <p>Obtain the instructor’s certification on the initial commission application and follow the application deadline in the official instructions. A score from this site is for study and cannot certify the course or exam.</p>
        <p><a href={ncOfficial.application}>Initial application and certification instructions</a> · <Link href={ncPaths.practice}>Independent North Carolina practice</Link></p>
      </section>
    </main>
  );
}
