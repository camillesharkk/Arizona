import Link from "next/link";
import { notFound } from "next/navigation";
import { droneModules, droneSources } from "@/data/canada-drone-content";
import { canadaDroneExam as exam } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";
import { LessonReadButton } from "../lesson-progress";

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
  const index = droneModules.findIndex(item => item.id === id);
  const module = droneModules[index];
  if (!module) notFound();

  const source = droneSources.find(item => item.id === module.sourceId);
  const syllabus = droneSources.find(item => item.id === "tp-15530");
  const previous = droneModules[index - 1];
  const next = droneModules[index + 1];

  return <main className="wrap hero grid study-flow">
    <nav aria-label="Breadcrumb"><Link href={exam.paths.guide}>Study guide</Link> / Introductory lesson</nav>
    <h1>{module.title}</h1>
    <p className="lede study-copy">{module.summary}</p>
    <section className="card grid study-flow" aria-labelledby="lesson">
      <h2 id="lesson">What to study</h2>
      {module.lesson.split("\n\n").map(paragraph => <p className="study-copy" key={paragraph}>{paragraph}</p>)}
    </section>
    <section className="grid study-flow" aria-labelledby="official-evidence">
      <h2 id="official-evidence">Official evidence</h2>
      {source && source.id !== syllabus?.id && <p><a href={source.url}>{source.title}</a> · {source.reference} · Checked <time dateTime={source.checkedAt}>{source.checkedAt}</time></p>}
      {syllabus && <p><a href={syllabus.url}>{syllabus.title}</a> · Section {index + 1}, {module.title} · Checked <time dateTime={syllabus.checkedAt}>{syllabus.checkedAt}</time></p>}
    </section>
    <LessonReadButton moduleId={id}>
      <Link className="btn btn-ghost" href={exam.paths.cards + "?topic=" + id}>Review cards on this topic</Link>
      <Link className="btn btn-ghost" href={exam.paths.practice + "?topic=" + id}>Practice this topic</Link>
    </LessonReadButton>
    <nav className="row" aria-label="Lesson navigation">
      {previous && <Link className="btn btn-ghost" href={exam.paths.guide + previous.id + "/"}>Previous lesson</Link>}
      {next ? <Link className="btn btn-primary" href={exam.paths.guide + next.id + "/"}>Next lesson</Link>
        : <Link className="btn btn-primary" href={exam.paths.guide}>Back to study guide</Link>}
    </nav>
  </main>;
}
