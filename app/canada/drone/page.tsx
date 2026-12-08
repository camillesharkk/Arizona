import Link from "next/link";
import { canadaDroneExam as exam, canadaDroneHomePath } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Canada Drone Pilot Study",
  description: "Understand Canada's drone pilot certification levels and explore the Reka Level 1 Complex theory preview.",
  path: canadaDroneHomePath,
});

export default function CanadaDrone() {
  return <main className="wrap hero">
    <h1>Canada drone pilot study</h1>
    <p className="lede">Plan your learning around the certificate and operation you intend to pursue.</p>
    <div className="grid grid-3">
      <section className="card">
        <h2>Basic operations</h2>
        <p>Begin with Transport Canada’s explanation of the certificate categories and where they apply.</p>
        <a href="https://tc.canada.ca/en/aviation/drone-safety/learn-rules-you-fly-your-drone/drone-operation-categories-pilot-certificates">See official operation categories</a>
      </section>
      <section className="card">
        <h2>Advanced operations</h2>
        <p>The Advanced theory exam is a prerequisite for sitting the Level 1 Complex theory exam.</p>
        <a href="https://tc.canada.ca/en/aviation/drone-safety/drone-pilot-licensing/take-drone-pilot-online-exam/advanced">See the official Advanced exam</a>
      </section>
      <section className="card">
        <h2>Level 1 Complex operations</h2>
        <p>Check the exam pathway, explore eight introductory topics and try an original free sample.</p>
        <Link className="btn btn-primary" href={exam.paths.home}>Open the Level 1 Complex preview</Link>
      </section>
    </div>
  </main>;
}
