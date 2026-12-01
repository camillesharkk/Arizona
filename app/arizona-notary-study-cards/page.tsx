import { MemberCopy } from "@/components/MemberCopy";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { paths } from "@/lib/paths";
import { isTopicSlug, publicStudyCards } from "@/lib/study-cards";
import { hasArizonaPro } from "@/lib/entitlements";
import { getSession } from "@/lib/session";
import { StudyCardsClient } from "@/components/StudyCardsClient";
import { PublicStudyCardExamples } from "@/components/PublicStudyCardExamples";

export const metadata = pageMeta({
  title: "Arizona Notary Study Cards",
  description: "Topic study cards for the Arizona exam: each card has the rule, an example, and the official source. The shorter flashcard deck is a separate page.",
  path: paths.studyCards,
});

export default async function StudyCardsPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; card?: string }>;
}) {
  const { topic, card } = await searchParams;
  const session = await getSession();
  const pro = await hasArizonaPro(session?.id);
  const cards = publicStudyCards(pro);
  const freeDeck = pro ? publicStudyCards(false) : cards;
  const freeCards = freeDeck.filter((card) => !card.locked && !card.pending).length;
  const allCards = publicStudyCards(true).filter((card) => !card.pending).length;
  return (
    <main className="wrap hero public-learning-page">
      <h1>Arizona Notary Study Cards</h1>
      <p className="lede">Flip a card for the rule. Use Previous and Next when you want the next one. Cards do not advance on their own.</p>
      {pro ? (
        <p className="notice">Pro is active. This deck includes the full set of {allCards} study cards.</p>
      ) : (
        <p className="notice">
          {freeCards}<MemberCopy member={<> study cards are available to all learners. Pro opens the rest of the </>}> study cards are free. Pro opens the rest of the </MemberCopy>{allCards}-card deck. <Link href={paths.pricing}>View Pro</Link>
        </p>
      )}
      <StudyCardsClient initialCardId={card} cards={cards} initialTopic={isTopicSlug(topic) ? topic : "all"} />
      <PublicStudyCardExamples state="AZ" cards={freeDeck} />
    </main>
  );
}
