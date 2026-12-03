import SharedPage from "@/app/preview/[state]/exam-guide/page";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Pennsylvania Notary Exam Guide",
  description: "Prepare for Pennsylvania’s official notary exam and see how the provider’s scoring differs from the raw practice score on this site.",
  path: "/pennsylvania/exam-guide/",
  index: true,
});

export default function Page() {
  return SharedPage({ params: Promise.resolve({ state: "pennsylvania" }) });
}
