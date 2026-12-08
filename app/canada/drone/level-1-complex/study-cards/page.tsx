import Link from "next/link";
import { droneModules } from "@/data/canada-drone-content";
import { canadaDroneExam as exam } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";
import { StudyCardReview } from "./study-card-review";

export const metadata = pageMeta({
  title: "Canada Level 1 Complex Study Cards",
  description: "Review introductory concepts across all eight TP 15530 knowledge areas with source-linked study cards.",
  path: exam.paths.cards,
});

type Props = { searchParams: Promise<{ topic?: string | string[]; view?: string | string[] }> };

export default async function StudyCards({ searchParams }: Props) {
  const { topic, view } = await searchParams;
  const initialTopic = typeof topic === "string" && droneModules.some(module => module.id === topic) ? topic : "all";

  const initialView = view === "due" || view === "reviewed" ? view : "all";

  return <main className="wrap hero grid study-flow">
    <h1>Level 1 Complex study cards</h1>
    <p className="lede study-copy">Recall the answer, open the card to check it, then rate what you remembered. Your free sample reviews are saved in this browser.</p>
    <StudyCardReview key={initialTopic + initialView} initialTopic={initialTopic} initialView={initialView} guidePath={exam.paths.guide} />
    <p className="row">
      <Link className="btn btn-primary" href={exam.paths.practice}>Try free practice</Link>
      <Link className="btn btn-ghost" href={exam.paths.pricing}>Canada Pro plan details</Link>
    </p>
  </main>;
}
