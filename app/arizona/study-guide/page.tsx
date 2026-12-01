import { MemberCopy } from "@/components/MemberCopy";
import Link from "next/link";
import { chapters } from "@/data/study-guide";
import { azExamDayExercises } from "@/data/az-exam-day-exercises";
import { getSource } from "@/data/sources";
import { examConfig } from "@/data/exam-config";
import { StudyGuide } from "@/components/StudyGuide";
import { paths } from "@/lib/paths";
import { eligibleExamPool } from "@/lib/quiz";
import { pageMeta } from "@/lib/seo";

const chapterReferences: Record<string, string[]> = {
  identification: ["ars_41_253", "ars_41_254", "ars_41_256"],
  acknowledgments: ["ars_41_254", "ars_41_264"],
  jurats: ["ars_41_253", "ars_41_264"],
  journals: ["az_sb_1479_2026"],
  "seals-fees": ["ars_41_267", "ars_41_316"],
  "prohibited-acts": ["ars_41_252", "ars_41_256"],
  "copy-certification": ["ars_41_252", "ars_41_319"],
  "electronic-ron": ["sos_remote_enotary", "az_sb_1479_2026"],
  "after-exam": ["ars_41_269"],
};

export const metadata = pageMeta({
  title: "Free Arizona Notary Study Guide 2026 | Rules & Examples",
  description: "Learn Arizona notary identification, notarial acts, journals, seals and prohibited acts with worked examples, official sources and topic practice. Free, no login.",
  path: paths.study,
});

function ExamDayExercises() {
  return <section aria-labelledby="exam-day-exercises">
    <h3 id="exam-day-exercises">Free exam-day practice</h3>
    <p>Try these original questions about the exam process.</p>
    <ol>
      {azExamDayExercises.map((exercise) => {
        const source = getSource(exercise.sourceId);
        const options = Object.entries(exercise.options);
        return <li key={exercise.id}>
          <p>{exercise.prompt}</p>
          <ol type="A">
            {options.map(([letter, option]) => <li key={letter}>{option.text}</li>)}
          </ol>
          <details className="explain">
            <summary>Show answer and explanation</summary>
            <p><strong>Correct answer</strong> {exercise.answer}. {exercise.options[exercise.answer].text}</p>
            <p><strong>Rule</strong> {exercise.rule}</p>
            <p><strong>Reasoning</strong> {exercise.reasoning}</p>
            <p><strong>Option feedback</strong></p>
            <ol type="A">
              {options.map(([letter, option]) => <li key={letter}>{option.feedback}</li>)}
            </ol>
            <p className="notice"><a href={source.url}>{source.title}</a> · {exercise.sourceSection} · Verified <time dateTime={exercise.verifiedOn}>{exercise.verifiedOn}</time></p>
          </details>
        </li>;
      })}
    </ol>
  </section>;
}

export default function StudyGuidePage() {
  return <StudyGuide
    stateCode="AZ"
    title={<MemberCopy member="Arizona Notary Study Guide 2026 — Rules, Examples & Topic Practice">Free Arizona Notary Study Guide 2026 — Rules, Examples & Topic Practice</MemberCopy>}
    lede={<>Learn what to do when an ID is damaged, a signer refuses an oath, or a document involves a conflict of interest. Every chapter includes a worked scenario, an official source and topic practice. <MemberCopy member="The core guide is included in your study tools.">The core guide is free and requires no login.</MemberCopy></>}
    introduction={<p>
      Use this guide alongside the <a href={examConfig.officialManualUrl}>Arizona Secretary of State’s October 2026 Notary Public Reference Manual (PDF)</a>.
      For later changes, use the <Link href={paths.laws}>verified Arizona law updates</Link> and chaptered statutes.
    </p>}
    sitePaths={paths}
    fullExamLabel="Full 45 practice exam"
    chapters={chapters.map((chapter) => ({
      ...chapter,
      source: getSource(chapter.source_id),
      references: chapterReferences[chapter.id]?.map(getSource),
      practiceHref: paths.topic(chapter.topic),
      cardsHref: `${paths.studyCards}?topic=${chapter.topic}`,
      mistakesHref: `${paths.mistakes}?topic=${chapter.topic}`,
      hasFreePractice: eligibleExamPool({ topic: chapter.topic, freeOnly: true }).length > 0,
      afterSource: chapter.id === "exam-day" ? <ExamDayExercises /> :
        chapter.id === "new-laws" ? <p><Link href={paths.laws}>Read the verified change and its effective date</Link></p> : undefined,
    }))}
  />;
}
