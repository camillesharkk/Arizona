import Link from "next/link";
import { canadaDroneExam as exam, canadaDroneHomePath } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Level 1 Complex Exam and Certificate Requirements",
  description: "Separate the requirements to sit Canada's Level 1 Complex exam, obtain a pilot certificate and conduct operations.",
  path: exam.paths.requirements,
});

export default function Requirements() {
  return <main className="wrap hero">
    <h1>Level 1 Complex requirements</h1>
    <p className="lede">Theory exam eligibility, the personal pilot certificate and actual operations are separate steps.</p>
    <div className="grid">
      <section className="card" id="exam">
        <h2>Before taking the theory exam</h2>
        <ol><li>Pass the Advanced Operations online exam.</li><li>Complete at least 20 hours of required remotely piloted aircraft systems (RPAS) ground school through a qualifying provider.</li></ol>
        <p>Read <a href="https://tc.canada.ca/en/aviation/drone-safety/drone-pilot-licensing/take-drone-pilot-online-exam/level-1-complex">Transport Canada’s exam instructions</a>. The Reka preview is open at any stage and does not issue a ground-school certificate.</p>
      </section>
      <section className="card" id="pilot-certificate">
        <h2>Apply for the personal pilot certificate</h2>
        <p>Under CAR 901.90, applicants must be at least 18, complete the required instruction and exams, and pass a qualifying flight review within the 12 months before applying.</p>
        <a href="https://laws-lois.justice.gc.ca/eng/regulations/SOR-96-433/section-901.90.html">See Canadian Aviation Regulations, section 901.90</a>
      </section>
      <section className="card">
        <h2>Check operator requirements before flying</h2>
        <p>Level 1 Complex flying is conducted under an RPAS Operator Certificate (RPOC). The RPOC is separate from the individual’s pilot certificate.</p>
        <a href="https://tc.canada.ca/en/aviation/drone-safety/learn-rules-you-fly-your-drone/drone-operation-categories-pilot-certificates/level-1-complex-operations">See Transport Canada’s operation requirements</a>
      </section>
    </div>
  </main>;
}
