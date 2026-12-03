import Link from "next/link";
import { NC_CHECKED, NC_INITIAL_REQUIREMENTS, ncOfficial } from "@/data/nc-resources";
import { ncPaths } from "@/lib/nc-site";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "North Carolina Notary Course and Written Exam", description: "Find an approved North Carolina notary course, prepare for its written exam and get the instructor certification for your first application.", path: ncPaths.examGuide });
export default function Page() {
  return (
    <main className="wrap hero">
      <h1>North Carolina Notary Course and Written Exam</h1>
      <p>Start with an approved traditional notary class. The classroom instruction and approved written exam are part of the first-commission process.</p>
      <p>Application sources reviewed {NC_CHECKED}. G.S. 10B-8 rechecked December 3, 2026.</p>
      <section className="card"><h2>Choose an approved class</h2>
        <p>Complete at least {NC_INITIAL_REQUIREMENTS.classroomHoursAtLeast} hours of approved classroom instruction in the {NC_INITIAL_REQUIREMENTS.monthsBeforeApplication} months before applying. The initial course-and-exam requirement exempts licensed North Carolina State Bar members.</p>
        <p><Link href={`${ncPaths.home}#courses`}>Find a North Carolina course</Link> · <a href={ncOfficial.manual}>Get the official manual</a> · <a href={ncOfficial.courseLaw}>Read G.S. 10B-8</a></p>
      </section>
      <section className="card"><h2>Prepare for the written exam</h2>
        <p>The law specifies notarial laws, procedures and ethics as the subjects. Use the manual alongside your course when reviewing identity, certificates and conflicts of interest. Ask the provider for the current format and exam-day instructions.</p>
        <p><Link href={ncPaths.passingScore}>Passing score and next steps</Link> · <Link href={ncPaths.study}>North Carolina study chapters</Link></p>
      </section>
      <section className="card"><h2>Get the application certified</h2>
        <p>After completing the course and passing the exam, use the current initial application and get the instructor’s course certification. Follow the form’s instructions for submission.</p>
        <p><a href={ncOfficial.application}>Initial appointment application</a> · <Link href={ncPaths.become}>First-commission checklist</Link></p>
      </section>
    </main>
  );
}
