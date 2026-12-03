import Link from "next/link";
import { laPaths } from "@/lib/la-site";
import { prepPacks } from "@/lib/prep-pack";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Louisiana Notary Exam Guide",
  description: "Review Louisiana’s four-hour computer exam, the scaled passing score of 70, exam-day study guide rules and original scenario practice.",
  path: laPaths.examGuide,
  index: true,
});

export default function Page() {
  const { fullCount, fullMinutes } = prepPacks.LA;

  return <main className="wrap">
    <h1>Louisiana Notary Exam Guide</h1>
    <div className="card">
      <h2>Official exam format</h2>
      <p>The Louisiana Secretary of State describes a four-hour computer exam with general knowledge and scenario-based items. You need a scaled score of 70 out of 100 to pass. The state exam page gives no item count.</p>
      <p>The Secretary of State’s current instructions allow the official 2026 study guide in the room. Check the instructions for the edition and tab rules for your sitting.</p>
      <p><a href="https://www.sos.la.gov/notary/get-exam-information">Louisiana Secretary of State exam information</a> · Checked <time dateTime="2026-12-03">December 3, 2026</time></p>

      <h2>Practice with original scenarios</h2>
      <p>Our {fullCount}-question, {fullMinutes}-minute practice set combines general knowledge and linked scenarios. Your results show raw practice accuracy by topic so you can decide what to review.</p>
      <p><Link href={laPaths.practice}>Open Louisiana practice</Link>{" · "}<Link href={laPaths.passingScore}>Scores and retakes</Link>{" · "}<Link href={laPaths.become}>Apply for a Louisiana commission</Link></p>
    </div>
  </main>;
}
