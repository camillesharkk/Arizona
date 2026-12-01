import SharedPage from "@/app/preview/[state]/questions/page";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Pennsylvania Notary Practice Questions",
  description: "Review Pennsylvania commission requirements, education, identification, notarial acts, and journals with official sources.",
  path: "/pennsylvania/questions/",
  index: true,
});

export default function Page() {
  return SharedPage({ params: Promise.resolve({ state: "pennsylvania" }) });
}
