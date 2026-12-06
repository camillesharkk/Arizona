import { Suspense, type ReactNode } from "react";
import { PracticeAfterword, type PracticeSample } from "@/components/PracticeAfterword";
import { PracticeQuestionFilter } from "@/components/PracticeQuestionFilter";
import { caStudyTopics } from "@/lib/ca-topics";
import { hiStudyTopics } from "@/lib/hi-topics";
import { hasPublicQuestionPage, publicPracticeSamples, publicQuestionPageSamples } from "@/lib/public-practice-samples";
import type { StateCode } from "@/lib/types";

export function PracticeQuestionContent({ code, samples = [], links = [], children }: {
  code: StateCode;
  samples?: PracticeSample[];
  links?: { href: string; label: string }[];
  children?: ReactNode;
}) {
  const imported = code === "OH" ? publicPracticeSamples("OH")
    : hasPublicQuestionPage(code) ? publicQuestionPageSamples(code) : [];
  const byId = new Map(samples.map(sample => [sample.question_id, sample]));
  for (const sample of imported) byId.set(sample.question_id, { ...sample, readOnly: !byId.has(sample.question_id) && code !== "OH" });
  const topics = code === "CA" ? caStudyTopics : code === "HI" ? hiStudyTopics : undefined;

  return <>
    <section id="question-bank" aria-labelledby="interactive-questions">
      {code === "AZ" && <span id="start" />}
      <h2 id="interactive-questions">Browse practice questions</h2>
      {children}
      <Suspense fallback={<p data-practice-loading>Loading question filters…</p>}>
        <PracticeQuestionFilter stateCode={code} topicChoices={topics?.map(({ id, label }) => ({ id, label, short: label }))} />
      </Suspense>
    </section>
    {code === "AZ" && <span id="sample-qa" />}
    <PracticeAfterword publicLanding samples={[...byId.values()]} links={links} />
  </>;
}
