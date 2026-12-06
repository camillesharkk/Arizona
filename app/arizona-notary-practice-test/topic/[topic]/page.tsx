import { MemberCopy } from "@/components/MemberCopy";
import Link from "next/link";
import { notFound } from "next/navigation";
import { topics } from "@/data/exam-config";
import { QuestionsClient } from "@/components/QuestionsClient";
import { PracticeAfterword } from "@/components/PracticeAfterword";
import { arizonaTopicNotes } from "@/data/arizona-public-topic-notes";
import { paths } from "@/lib/paths";
import { publicArizonaTopicSamples } from "@/lib/public-practice-samples";
import { eligibleExamPool } from "@/lib/quiz";
import { pageMeta } from "@/lib/seo";
import type { TopicId } from "@/lib/types";

export function generateStaticParams() {
  return topics.map((t) => ({ topic: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const t = topics.find((x) => x.id === topic);
  if (!t) return { title: "Topic Practice" };
  return pageMeta({
    title: `Arizona Notary ${t.label} Practice`,
    description: `Review Arizona notary rules on ${t.label.toLowerCase()}, with official sources and practice options.`,
    path: paths.topic(t.id),
  });
}

export default async function TopicPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const t = topics.find((x) => x.id === topic);
  if (!t) notFound();
  const topicId = t.id as TopicId;
  const note = arizonaTopicNotes[topicId];
  const copyCertification = topicId === 'copy-certification';
  const freeCount = eligibleExamPool({ topic: topicId, freeOnly: true }).length;
  const allCount = eligibleExamPool({ topic: topicId }).length;
  return (
    <main className="wrap hero public-question-page" data-public-practice>
      <p className="kicker">Topic Practice</p>
      <h1>Arizona Notary Practice: {t.label}</h1>
      <p className="lede">
        <MemberCopy member={freeCount > 0
          ? `${freeCount} of ${allCount} questions in this topic are available to all learners. Explanations show as soon as you answer. The rest are Pro.`
          : `All ${allCount} questions in this topic are Pro-only. Quick 10 and topics that have starter questions stay available.`}>{freeCount > 0
          ? `${freeCount} of ${allCount} questions in this topic are free. Explanations show as soon as you answer. The rest are Pro.`
          : `All ${allCount} questions in this topic are Pro-only. Free Quick 10 and topics that have free questions stay available.`}</MemberCopy>
      </p>
      <p className="tool-row">
        <Link className="btn btn-primary" href={`${paths.practice}?mode=quick`}>Start Free Arizona Quick 10</Link>
        <Link href={`${paths.study}#${topicId}`}>Read the study guide</Link>
        <Link href={paths.resources}>Official Arizona resources</Link>
      </p>
      <section className="card" aria-labelledby="topic-rule">
        <h2 id="topic-rule">Arizona rule to know</h2>
        {note.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        <ul>{note.sources.map(source => <li key={source.href}><a href={source.href}>{source.label}</a></li>)}</ul>
        <p>Official sources checked <time dateTime={copyCertification ? "2026-12-03" : "2026-12-01"}>{copyCertification ? "December 3, 2026" : "December 1, 2026"}</time>.</p>
      </section>
      <section id="question-bank" aria-labelledby="interactive-questions">
        <h2 id="interactive-questions">Interactive topic practice</h2>
        <QuestionsClient topic={topicId} focusOnLoad={false} />
      </section>
      <PracticeAfterword publicLanding readOnly samples={publicArizonaTopicSamples(topicId)} links={[]} />
    </main>
  );
}
