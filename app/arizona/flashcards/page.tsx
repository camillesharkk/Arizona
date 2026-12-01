import { FlashcardsClient } from "@/components/FlashcardsClient";
import { PublicStudyCardExamples } from "@/components/PublicStudyCardExamples";
import { flashcards } from "@/data/flashcards";
import { findSource } from "@/data/sources";
import { hasArizonaPro } from "@/lib/entitlements";
import { FREE_FLASHCARD_PREVIEW } from "@/lib/product";
import { pageMeta } from "@/lib/seo";
import { paths } from "@/lib/paths";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata = pageMeta({
  title: "Arizona Notary Flashcards",
  description: "A short Arizona flip deck for fees, dates, definitions, and prohibited acts. Topic study cards, with a rule and a source on each card, are a separate deck.",
  path: paths.flashcards,
});

export default async function FlashcardsPage() {
  const session = await getSession();
  const pro = Boolean(session && await hasArizonaPro(session.id));
  const freeDeck = flashcards.slice(0, FREE_FLASHCARD_PREVIEW);
  const cards = pro ? flashcards : freeDeck;
  const freeExamples = freeDeck.flatMap(card => {
    const source = findSource(card.source_id);
    return source ? [{ ...card, sourceLabel: source.reference, sourceUrl: source.url, locked: false, pending: false }] : [];
  });
  return (
    <main className="wrap flash-page public-learning-page">
      <h1>Flashcards</h1>
      <FlashcardsClient cards={cards} totalCount={flashcards.length} />
      <PublicStudyCardExamples state="AZFlashcards" cards={freeExamples} />
    </main>
  );
}
