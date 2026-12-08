import { CanadaLearningViews } from "@/components/CanadaLearningViews";
import { canadaDroneExam as exam } from "@/lib/learning-projects";
import { getPracticeQuestions, practiceTopics } from "@/lib/canada-drone-practice";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Level 1 Complex Question Review", description: "Review your Canada drone wrong answers and saved questions.",
  path: exam.paths.review, index: false,
});

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const mode = (await searchParams).view === "favorites" ? "favorites" : "wrong";
  const questions = [...practiceTopics.keys()].flatMap(domain => getPracticeQuestions(domain).map(({ id, prompt }) => ({ id, prompt, domain })));
  return <main className="wrap hero">
    <h1>{mode === "favorites" ? "Level 1 Complex favorites" : "Level 1 Complex wrong answers"}</h1>
    <CanadaLearningViews mode={mode} questions={questions} />
  </main>;
}
