import { CanadaLearningViews } from "@/components/CanadaLearningViews";
import { droneModules } from "@/data/canada-drone-content";
import { canadaDroneExam as exam } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Level 1 Complex daily study", description: "Continue from what you have read, answered or scheduled for review.", path: exam.paths.daily, index: false });

export default function Page() {
  return <main className="wrap hero">
    <h1>Level 1 Complex daily study</h1>
    <p className="lede">Continue from what you have read, answered or scheduled for review.</p>
    <CanadaLearningViews mode="daily" modules={droneModules.map(({ id, title }) => ({ id, title }))} />
  </main>;
}
