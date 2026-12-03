import SharedPage from "@/app/preview/[state]/exam-guide/page";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "New York Notary Exam Guide",
  description: "Review New York’s one-hour multiple-choice notary exam, pass-or-fail results and how its official format differs from the practice set.",
  path: "/new-york/exam-guide/",
  index: true,
});

export default function Page() {
  return SharedPage({ params: Promise.resolve({ state: "new-york" }) });
}
