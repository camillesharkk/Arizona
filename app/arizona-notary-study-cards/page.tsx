import { StudyCardsPageContent } from "@/components/StudyCardsPageContent";
import { pageMeta } from "@/lib/seo";
import { paths } from "@/lib/paths";

export const metadata = pageMeta({
  title: "Arizona Notary Study Cards",
  description: "Flip five free Arizona notary study cards. Pro and Lifetime Pro unlock the full deck with rules, examples, and official sources.",
  path: paths.studyCards,
});

export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string; card?: string }> }) {
  return <StudyCardsPageContent stateCode="AZ" title="Arizona Notary Study Cards"
    paths={paths} query={await searchParams} />;
}
