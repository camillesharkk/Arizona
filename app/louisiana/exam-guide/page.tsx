import SharedPage from "@/app/preview/[state]/exam-guide/page";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Louisiana Notary Exam Guide",
  description: "Compare Louisiana’s official computer exam with the scenario-based practice set, and find guidance on results, retakes and commissioning.",
  path: "/louisiana/exam-guide/",
  index: true,
});

export default function Page() {
  return SharedPage({ params: Promise.resolve({ state: "louisiana" }) });
}
