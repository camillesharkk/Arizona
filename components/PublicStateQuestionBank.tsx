import Link from "next/link";
import type { ReactNode } from "react";
import { PracticeAfterword } from "@/components/PracticeAfterword";
import { publicQuestionPageSamples, publicQuestionPageTopics } from "@/lib/public-practice-samples";

export function PublicStateQuestionBank({
  code, name, paths, intro, children,
}: {
  code: keyof typeof publicQuestionPageTopics;
  name: string;
  paths: { practice: string; study: string; resources: string };
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="wrap hero public-question-page">
      <h1>{code === 'NC' ? `${name} Notary Questions and Answers` : `${name} Notary Practice Questions`}</h1>
      <p>Review {publicQuestionPageTopics[code]}. These original practice questions are separate from the state’s official assessment.</p>
      {intro}
      <PracticeAfterword readOnly samples={publicQuestionPageSamples(code)} links={[]} />
      <p className="tool-row">
        <Link className="btn btn-primary" href={`${paths.practice}?mode=quick`}>Start Free {name} Quick 10</Link>
        <Link href={paths.study}>{name} study guide</Link>
        <Link href={paths.resources}>Official {name} resources</Link>
      </p>
      <section id="question-bank" aria-labelledby="interactive-questions">
        <h2 id="interactive-questions">Interactive question bank</h2>
        {children}
      </section>
    </main>
  );
}
