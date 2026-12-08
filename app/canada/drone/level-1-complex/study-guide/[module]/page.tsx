import Link from "next/link";
import { canadaDroneExam as exam, canadaDroneHomePath } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";

import { notFound } from "next/navigation";
import { droneModules, droneSources } from "@/data/canada-drone-content";

type Props = { params: Promise<{ module: string }> };

export function generateStaticParams() {
  return droneModules.map(module => ({ module: module.id }));
}

export async function generateMetadata({ params }: Props) {
  const id = (await params).module;
  const module = droneModules.find(item => item.id === id);
  if (!module) notFound();
  return pageMeta({ title: module.title + " for Level 1 Complex", description: module.summary, path: exam.paths.guide + id + "/" });
}

export default async function Lesson({ params }: Props) {
  const id = (await params).module;
  const module = droneModules.find(item => item.id === id);
  if (!module) notFound();
  const source = droneSources.find(item => item.id === module.sourceId);
  return <main className="wrap hero">
    <p><Link href={exam.paths.guide}>Study guide</Link> / Introductory lesson</p>
    <h1>{module.title}</h1>
    <p className="lede">{module.summary}</p>
    <section className="card" aria-labelledby="lesson">
      <h2 id="lesson">What to study</h2>
      {module.lesson.split("\n\n").map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    </section>
    {source && <p>Official source: <a href={source.url}>{source.title}</a> · {source.reference} · Checked {source.checkedAt}</p>}
    <Link className="btn btn-primary" href={exam.paths.practice}>Try free practice</Link>
  </main>;
}
