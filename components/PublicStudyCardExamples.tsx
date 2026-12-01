import "server-only";
import type { PublicStudyCard } from "@/lib/study-cards";

// These are existing authored cards in the public decks. Keep the selection
// explicit so an edit to deck order or a new card cannot change the examples.
const exampleIds: Record<string, readonly [string, string]> = {
  AZ: ["kc-advice", "kc-fee"],
  AZFlashcards: ["kc-id", "kc-appearance"],
  AR: ["ar-card-008", "ar-card-016"],
  CA: ["ca-card-acts", "ca-card-journal"],
  CO: ["co-card-017", "co-card-026"],
  CT: ["ct-card-id-documents", "ct-card-jurat"],
  HI: ["hi-card-001", "hi-card-022"],
  IL: ["il-card-016", "il-card-034"],
  IN: ["in-card-002", "in-card-018"],
  LA: ["la-card-qualification-sequence", "la-card-execution-map"],
  ME: ["me-card-008", "me-card-016"],
  MD: ["md-card-017", "md-card-034"],
  MO: ["mo-card-020", "mo-card-040"],
  MT: ["mt-card-015", "mt-card-020"],
  NE: ["ne-card-005", "ne-card-015"],
  NV: ["nv-card-015", "nv-card-020"],
  NJ: ["nj-card-005", "nj-card-010"],
  NM: ["nm-card-010", "nm-card-015"],
  NY: ["ny-card-two-years", "ny-card-ack"],
  NC: ["nc-card-id-document", "nc-card-oath"],
  OH: ["oh-card-010", "oh-card-025"],
  OR: ["or-card-026", "or-card-040"],
  PA: ["pa-card-id", "pa-card-remote"],
  RI: ["ri-card-010", "ri-card-015"],
  TX: ["tx-card-015", "tx-card-020"],
  UT: ["ut-card-010", "ut-card-028"],
  VT: ["vt-card-008", "vt-card-038"],
  WI: ["wi-card-010", "wi-card-020"],
  WY: ["wy-card-020", "wy-card-030"],
};

type ExampleCard = Pick<PublicStudyCard, "id" | "front" | "back" | "rule" | "boundary" | "example" | "mixup" | "sourceLabel" | "sourceUrl" | "locked" | "pending"> & {
  checkedOn?: string;
};

const ncDefinitions = "https://ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_10B/GS_10B-3.html";
const exampleSources: Record<string, { sourceUrl: string; sourceLabel?: string }> = {
  "ca-card-journal": {
    sourceUrl: "https://notary.cdn.sos.ca.gov/forms/notary-handbook-current.pdf",
    sourceLabel: "Gov. Code § 8206, reproduced in the California Notary Public Handbook",
  },
  "nc-card-id-document": { sourceUrl: ncDefinitions },
  "nc-card-oath": { sourceUrl: ncDefinitions },
  "oh-card-010": { sourceUrl: "https://codes.ohio.gov/ohio-revised-code/section-147.65" },
  "oh-card-025": { sourceUrl: "https://codes.ohio.gov/ohio-revised-code/section-147.542" },
};

export function PublicStudyCardExamples({ state, cards }: {
  state: string;
  cards: readonly ExampleCard[];
}) {
  const examples = (exampleIds[state] ?? []).flatMap(id => {
    const card = cards.find(item => item.id === id);
    if (!card || card.locked || card.pending || !card.front.trim() || !(card.rule || card.back).trim() ||
      !card.sourceLabel.trim() || !card.sourceUrl.startsWith("https://")) return [];
    return [{ ...card, ...exampleSources[id] }];
  });
  if (!examples.length) return null;

  return (
    <section aria-labelledby="free-study-card-examples" style={{ marginTop: 24 }}>
      <h2 id="free-study-card-examples">Free study card examples</h2>
      {examples.map(card => (
        <article key={card.id} className="card" style={{ marginTop: 16 }}>
          <h3>{card.front}</h3>
          <details className="study-source">
            <summary>Show answer and official source</summary>
            {card.back && card.back !== card.rule && card.rule ? <p><strong>Answer. </strong>{card.back}</p> : null}
            <p><strong>Rule. </strong>{card.rule || card.back}</p>
            {card.boundary ? <p><strong>When it applies. </strong>{card.boundary}</p> : null}
            {card.example ? <p><strong>Example. </strong>{card.example}</p> : null}
            {card.mixup ? <p><strong>Common mix-up. </strong>{card.mixup}</p> : null}
            <p><strong>Official source. </strong><a href={card.sourceUrl}>{card.sourceLabel}</a></p>
            {card.checkedOn ? <p>Source checked <time dateTime={card.checkedOn}>{card.checkedOn}</time>.</p> : null}
          </details>
        </article>
      ))}
    </section>
  );
}
