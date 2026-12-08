import { CanadaLearningViews } from "@/components/CanadaLearningViews";
import { droneModules } from "@/data/canada-drone-content";
import { canadaDroneExam as exam } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Level 1 Complex progress", description: "Track scores, completed study and area-level results for this project.", path: exam.paths.progress, index: false });

export default function Page() {
  return <main className="wrap hero">
    <h1>Level 1 Complex progress</h1>
    <p className="lede">Track scores, completed study and area-level results for this project.</p>
    <CanadaLearningViews mode="progress" modules={droneModules.map(({ id, title }) => ({ id, title }))} />
  </main>;
}
