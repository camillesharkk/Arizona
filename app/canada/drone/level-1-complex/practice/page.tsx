import Link from "next/link";
import { droneModules } from "@/data/canada-drone-content";
import { canadaDroneExam as exam } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";
import { getPracticeQuestions, officialComplexExam, practiceSourcesChecked, practiceTopics } from "@/lib/canada-drone-practice";
import { PracticeForm, PlainPracticeForm } from "./practice-form";
import { PracticeMenu } from "./practice-menu";
import styles from "./practice.module.css";

export const metadata = pageMeta({
  title: "Canada Drone Level 1 Complex Practice Test | Free Quick 10",
  description: "Try 10 original Level 1 Complex drone exam practice questions or focus on a topic. See your score and source-linked explanations.",
  path: exam.paths.practice,
});

export default async function CanadaDroneLevelOnePractice({
  searchParams,
}: {
  searchParams: Promise<{ session?: string | string[]; topic?: string | string[] }>;
}) {
  const query = await searchParams;
  const domain = typeof query.topic === "string" ? droneModules.find((module) => module.id === query.topic) : undefined;
  const quick = query.session === "quick" && query.topic === undefined;
  const questions = getPracticeQuestions(domain?.id);
  const topics = droneModules.map(({ id, title }) => ({ id, title, questions: practiceTopics.get(id) ?? [] }));
  const sessionPath = domain ? exam.paths.practice + "?topic=" + domain.id : exam.paths.practice + "?session=quick";
  const isRunning = (quick || domain) && questions.length > 0;

  return (
    <main className={`wrap hero grid study-flow ${styles.practice}`} data-canada-drone-practice>
      <header className="grid study-flow">
        {isRunning && <Link href={exam.paths.practice}>All practice options</Link>}
        <p className="kicker">Canada · Drone pilot exam prep</p>
        <h1>{isRunning ? domain?.title ?? "Quick 10" : "Level 1 Complex Practice Test"}</h1>
        {isRunning ? (
          <p className="study-copy">{questions.length} original questions · Free · Untimed</p>
        ) : (
          <p className="study-copy">Practise with original questions and review each answer with source-linked explanations.</p>
        )}
      </header>
      {isRunning ? (
        <>
          <PracticeForm
            questions={questions}
            domain={domain?.id}
            sessionPath={sessionPath}
            sourceChecked={practiceSourcesChecked}
            topicTitles={Object.fromEntries(topics.map(({ id, title }) => [id, title]))}
          />
          <noscript>
            <PlainPracticeForm questions={questions} domain={domain?.id} sessionPath={sessionPath} />
          </noscript>
        </>
      ) : (
        <>
          {query.topic !== undefined && <p>There is no published practice set for this topic yet.</p>}
          <PracticeMenu count={getPracticeQuestions().length} topics={topics} />
          <p className="study-copy">
            The official exam has {exam.questions} questions, a {exam.minutes}-minute time limit and an{" "}
            {exam.passPercent}% passing score. <a href={officialComplexExam.url}>Transport Canada exam details</a>
          </p>
        </>
      )}
    </main>
  );
}
