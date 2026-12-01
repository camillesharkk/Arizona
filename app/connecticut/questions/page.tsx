import SharedPage from "@/app/preview/[state]/questions/page";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Connecticut Notary Practice Questions", description: "Review Connecticut commissioning, identification, acknowledgments, copies, and conflicts with answers and official sources.", path: "/connecticut/questions/", index: true });
export default function Page(props: { searchParams: Promise<{ topic?: string; attempt?: string }> }) {
  return SharedPage({ ...props, params: Promise.resolve({ state: "connecticut" }) });
}
