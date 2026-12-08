import { NotaryHome } from "@/components/NotaryHome";
import { globalCatalogEnabled, notaryHomePath } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";
import "../../national-home.css";
import "../../editorial-home.css";
import "../../learner-reviews.css";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return pageMeta({
    title: "Notary Practice Tests by State",
    description: "Prepare for your U.S. state's notary public exam with practice questions, answer explanations, and study guides.",
    path: notaryHomePath,
    index: globalCatalogEnabled(),
  });
}

export default function Page() {
  return <NotaryHome />;
}
