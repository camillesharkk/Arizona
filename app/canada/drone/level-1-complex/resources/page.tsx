import Link from "next/link";
import { canadaDroneExam as exam, canadaDroneHomePath } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";

import { droneSources } from "@/data/canada-drone-content";

export const metadata = pageMeta({
  title: "Canada Level 1 Complex Official Study Resources",
  description: "Find the Transport Canada exam instructions, knowledge requirements and Canadian Aviation Regulations used in the Reka preview.",
  path: exam.paths.resources,
});

export default function Resources() {
  return <main className="wrap hero">
    <h1>Official Level 1 Complex resources</h1>
    <p className="lede">Use these primary sources to check exam scope, licensing rules and the documents cited in the preview.</p>
    <ul className="grid">
      {droneSources.map(source => <li key={source.id}>
        <a href={source.url}>{source.title}</a>
        <p>{source.reference} · Checked <time dateTime={source.checkedAt}>{source.checkedAt}</time></p>
      </li>)}
    </ul>
  </main>;
}
