import Link from "next/link";
import { canadaDroneExam as exam } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Canada Drone Level 1 Complex Theory Prep",
  description: "Explore the Canadian Level 1 Complex theory exam format, requirements, introductory lessons and free practice.",
  path: exam.paths.home,
});

export default function CanadaDroneProject() {
  return <main className="wrap hero grid study-flow">
    <header className="grid study-flow">
      <p className="kicker">Canada · Theory prep preview</p>
      <h1>Level 1 Complex drone exam prep</h1>
      <p className="lede study-copy">Review the theory behind Transport Canada’s Level 1 Complex exam and check which step applies to you.</p>
      <div className="row">
        <Link className="btn btn-primary" href={exam.paths.practice + "?session=quick"}>Try 10 free questions</Link>
      </div>
    </header>
    <section className="card grid study-flow" aria-labelledby="official-format">
      <h2 id="official-format">Official exam format</h2>
      <p>{exam.questions} multiple-choice questions · {exam.minutes} minutes · {exam.passPercent}% minimum to pass</p>
      <a href="https://tc.canada.ca/en/aviation/drone-safety/drone-pilot-licensing/take-drone-pilot-online-exam/level-1-complex">Read the Transport Canada exam page</a>
    </section>
    <section className="grid study-flow" id="next-step" aria-labelledby="next-step-heading">
      <h2 id="next-step-heading">Find your next step</h2>
      <details className="card"><summary>I haven’t passed the Advanced exam</summary><p>Check the <a href="https://tc.canada.ca/en/aviation/drone-safety/drone-pilot-licensing/take-drone-pilot-online-exam/advanced">official Advanced exam</a>. You can explore the Reka preview while preparing.</p></details>
      <details className="card"><summary>I passed Advanced and need ground school</summary><p>Check the qualifying ground-school requirements in <a href="https://laws-lois.justice.gc.ca/eng/regulations/SOR-96-433/section-901.90.html">CAR 901.90</a> before choosing a provider.</p></details>
      <details className="card"><summary>I’m taking or have finished ground school</summary><p><Link href={exam.paths.guide}>Review the introductory modules</Link> and check <Link href={exam.paths.requirements}>when you can sit the official exam</Link>.</p></details>
      <details className="card"><summary>I passed the Level 1 Complex theory exam</summary><p><Link href={exam.paths.requirements + "#pilot-certificate"}>Check the flight review and certificate application steps</Link>.</p></details>
    </section>
  </main>;
}
