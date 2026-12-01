import SharedPage from "@/app/preview/[state]/questions/page";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Louisiana Notary Practice Questions",
  description: "Read original Louisiana notary questions on qualifying, bonds, parish rules, authentic acts, and mandates with official sources.",
  path: "/louisiana/questions/",
  index: true,
});

export default function Page() {
  return SharedPage({ params: Promise.resolve({ state: "louisiana" }) });
}
