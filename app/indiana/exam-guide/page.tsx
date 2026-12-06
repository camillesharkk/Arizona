import Link from "next/link";
import { IN_OFFICIAL_EXAM, inPaths } from "@/lib/in-site";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Indiana Notary Exam Guide", description: "Open Indiana’s assigned course and notary exam in Learner Hub, check completion, and locate the active commission certificate.", path: inPaths.examGuide });

export default function Page() {
  const faq = IN_OFFICIAL_EXAM.source;
  return <main className="wrap hero">
    <h1>Indiana Notary Exam Guide</h1>
    <p>After the state approves your submitted application, the Secretary of State’s system sends an email when your education is ready.</p>
    <p>Application workflow reviewed November 13, 2026. The Secretary of State’s May 2026 FAQ was rechecked November 27 and December 3, 2026.</p>
    <section className="card"><h2>Open the official course and exam</h2>
      <ol>
        <li>Sign into the <a href="https://apphub.notary.sos.in.gov/">state notary system</a> with Access IN.</li>
        <li>Use the menu in the top right to switch from Applicant Hub to Learner Hub.</li>
        <li>Complete the assigned course and take the {IN_OFFICIAL_EXAM.questionCount}-question exam. Check the status under the Courses and Exams tabs.</li>
      </ol>
      <p><a href={`${faq}#page=6`}>Secretary of State instructions for Learner Hub and testing</a></p>
    </section>
    <section className="card"><h2>Prepare for the exam</h2>
      <p>Review identification and appearance, the differences between acknowledgments and jurats, and the rules for completing certificates. Use the <Link href={inPaths.study}>Indiana study chapters</Link> and <Link href={`${inPaths.practice}#sample-questions`}>worked examples</Link> to check your reasoning.</p>
      <p><Link href={inPaths.passingScore}>See Indiana’s passing score and retake rules</Link></p>
    </section>
    <section className="card"><h2>Check the commission after the exam</h2>
      <p>Open My Commission in Learner Hub to download the certificate once approved. Check the active commission and effective dates before performing acts.</p>
      <p><a href={`${faq}#page=8`}>Official certificate instructions</a> · <Link href={inPaths.become}>First-application checklist</Link></p>
    </section>
  </main>;
}
