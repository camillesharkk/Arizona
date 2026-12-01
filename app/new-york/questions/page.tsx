import SharedPage from "@/app/preview/[state]/questions/page";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "New York Notary Practice Questions",
  description: "Read original New York notary questions about appointment, exam exemptions, fees, journals, and electronic notarization.",
  path: "/new-york/questions/",
  index: true,
});

export default function Page() {
  return SharedPage({ params: Promise.resolve({ state: "new-york" }) });
}
