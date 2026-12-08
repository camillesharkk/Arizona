import Link from "next/link";
import { canadaDroneExam as exam } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Level 1 Complex Community Insights",
  description: "Canada drone study discussion and official references.", path: exam.paths.community, index: false });

export default function Page() {
  return <main className="wrap hero">
    <h1>Level 1 Complex Community Insights</h1>
    <section className="card">
      <h2>Canada project discussions</h2>
      <p>Posting and replies for this project are closed while the project-specific moderation and access controls are being verified.</p>
      <p>For questions about the exam pathway, see the requirements and source register.</p>
      <div className="row">
        <Link className="btn btn-primary" href={exam.paths.requirements}>Check the requirements</Link>
        <Link className="btn btn-ghost" href={exam.paths.resources}>Browse official resources</Link>
      </div>
    </section>
  </main>;
}
