import { StudyCardsPageContent } from "@/components/StudyCardsPageContent";
import { ctTopics } from "@/data/ct-content";
import { ctPaths } from "@/lib/ct-site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Connecticut Notary Study Cards",
  description: "Flip five free Connecticut notary study cards and review the official sources. Pro and Lifetime Pro unlock the full deck.",
  path: ctPaths.studyCards,
  index: true,
});

export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string; card?: string }> }) {
  return <StudyCardsPageContent stateCode="CT" title="Connecticut Study Cards"
    topics={ctTopics} paths={ctPaths} query={await searchParams} />;
}
