import Link from "next/link";
import { canadaDroneExam as exam } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";
import { droneModules } from "@/data/canada-drone-content";
import { LessonProgress } from "./lesson-progress";

export const metadata = pageMeta({
  title: "Canada Level 1 Complex Introductory Study Guide",
  description: "Explore introductory lessons for the eight Transport Canada Level 1 Complex knowledge areas.",
  path: exam.paths.guide,
});

export default function StudyGuide() {
  return <main className="wrap hero grid study-flow">
    <h1>Level 1 Complex study guide</h1>
    <p className="lede study-copy">Start with eight introductory lessons organized by the TP 15530 knowledge areas. Each lesson connects to a related study card and practice topic.</p>
    <LessonProgress lessonIds={droneModules.map(module => module.id)} />
    <div className="grid grid-2">{droneModules.map(module => <article key={module.id} className="card">
      <h2><Link href={exam.paths.guide + module.id + "/"}>{module.title}</Link></h2>
      <p>{module.summary}</p>
    </article>)}</div>
  </main>;
}
