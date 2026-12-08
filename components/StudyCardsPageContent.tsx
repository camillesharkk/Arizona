import "server-only";
import type { ReactNode } from "react";
import { MemberUnlocked } from "@/components/MemberUnlocked";
import { PublicStudyCardExamples } from "@/components/PublicStudyCardExamples";
import { StudyCardsClient } from "@/components/StudyCardsClient";
import { caCards } from "@/data/ca-cards";
import { hiCards } from "@/data/hi-cards";
import { hasStatePro } from "@/lib/entitlements";
import { prepPacks } from "@/lib/prep-pack";
import { getSession } from "@/lib/session";
import { fixedStudyCardSample, toPublicRuleCards } from "@/lib/study-card-access";
import { publicStudyCards } from "@/lib/study-cards";
import type { StateCode } from "@/lib/types";

type StudyCardsProps = {
  stateCode: StateCode;
  title: string;
  topics?: readonly { id: string; label: string }[];
  paths: { studyCards: string; daily: string; practice: string };
  query: { topic?: string; card?: string };
  memberIntroduction?: ReactNode;
  guideBaseHref?: string;
};

const decks = new Map<StateCode, ReturnType<typeof publicStudyCards>>();

export async function StudyCardsPageContent({ stateCode, title, topics, paths, query, memberIntroduction, guideBaseHref }: StudyCardsProps) {
  const session = await getSession();
  const pro = await hasStatePro(session?.id, stateCode);
  let cards = decks.get(stateCode);
  if (!cards) {
    cards = stateCode === "AZ" ? publicStudyCards(true) : toPublicRuleCards(
      stateCode === "CA" ? caCards : stateCode === "HI" ? hiCards : prepPacks[stateCode].cards,
    );
    decks.set(stateCode, cards);
  }
  const sample = fixedStudyCardSample(stateCode, cards.filter(card => !card.pending && !card.locked));
  const availableCards = pro ? cards : sample;
  const requestedCard = availableCards.find(card => card.id === query.card);
  const requestedTopic = pro && (topics?.some(item => item.id === query.topic) ?? cards.some(card => card.topic === query.topic))
    ? query.topic! : "all";
  const topic = requestedCard && requestedCard.topic !== requestedTopic ? "all" : requestedTopic;

  return (
    <main className="wrap hero public-learning-page">
      <div className="feature-title"><h1>{title}</h1>{pro && <MemberUnlocked />}</div>
      <p className="lede">{pro
        ? "Flip each card to review the rule and its official source. Use Previous and Next to move through the deck."
        : "Flip all " + sample.length + " free sample cards to see the rule and official source. Pro and Lifetime Pro unlock the full deck."}</p>
      {pro ? memberIntroduction : null}
      <StudyCardsClient
        cards={availableCards}
        initialTopic={topic}
        initialCardId={requestedCard?.id}
        topics={pro ? topics : []}
        cardsHref={paths.studyCards}
        dailyHref={paths.daily}
        practiceBaseHref={paths.practice}
        guideBaseHref={guideBaseHref}
        labelState={stateCode === "HI" ? "HI" : undefined}
        stateCode={stateCode}
        sampleState={pro ? undefined : stateCode}
        signedOut={!session}
      />
      <PublicStudyCardExamples state={stateCode} cards={sample} />
    </main>
  );
}
