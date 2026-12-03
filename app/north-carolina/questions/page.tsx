import SharedPage from "@/app/preview/[state]/questions/page";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "North Carolina Notary Questions and Answers", description: "Study North Carolina identification, acknowledgments, certificates, conflicts, and fees with answers and official references.", path: "/north-carolina/questions/", index: true });

export default function Page() {
  return SharedPage({ params: Promise.resolve({ state: "north-carolina" }) });
}
