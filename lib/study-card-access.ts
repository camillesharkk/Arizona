import type { PublicStudyCard } from "./study-cards";
import type { StateCode } from "./types";

export const STUDY_CARD_SAMPLE_COUNT = 5;

// Preserve the existing public examples and select the same deck wherever a state offers a sample.
const sampleIds: Record<StateCode, readonly string[]> = {
  AZ: ["kc-id", "kc-appearance", "kc-thumbprint", "kc-advice", "kc-fee"],
  AR: ["ar-card-008", "ar-card-016", "ar-card-017", "ar-card-023", "ar-card-031"],
  CA: ["ca-card-acts", "ca-card-journal", "ca-card-education", "ca-card-fees", "ca-card-id"],
  CO: ["co-card-017", "co-card-026", "co-card-001", "co-card-027", "co-card-035"],
  CT: ["ct-card-id-documents", "ct-card-jurat", "ct-card-eligibility", "ct-card-certificate", "ct-card-journal"],
  HI: ["hi-card-001", "hi-card-022", "hi-card-005", "hi-card-009", "hi-card-013"],
  IL: ["il-card-016", "il-card-034", "il-card-001", "il-card-017", "il-card-043"],
  IN: ["in-card-002", "in-card-018", "in-card-013", "in-card-026", "in-card-034"],
  LA: ["la-card-qualification-sequence", "la-card-execution-map", "la-card-reading-assessment", "la-card-continuing-status", "la-card-present-gift"],
  ME: ["me-card-008", "me-card-016", "me-card-017", "me-card-025", "me-card-034"],
  MD: ["md-card-017", "md-card-034", "md-card-001", "md-card-018", "md-card-035"],
  MO: ["mo-card-020", "mo-card-040", "mo-card-001", "mo-card-021", "mo-card-041"],
  MT: ["mt-card-015", "mt-card-020", "mt-card-001", "mt-card-006", "mt-card-021"],
  NE: ["ne-card-005", "ne-card-015", "ne-card-006", "ne-card-016", "ne-card-021"],
  NV: ["nv-card-015", "nv-card-020", "nv-card-001", "nv-card-006", "nv-card-021"],
  NJ: ["nj-card-005", "nj-card-010", "nj-card-011", "nj-card-016", "nj-card-021"],
  NM: ["nm-card-010", "nm-card-015", "nm-card-001", "nm-card-016", "nm-card-021"],
  NC: ["nc-card-id-document", "nc-card-oath", "nc-card-witness-roles", "nc-card-ten-dollar-signature", "nc-card-seal-ownership"],
  NY: ["ny-card-two-years", "ny-card-ack", "ny-card-name", "ny-card-journal-fields", "ny-card-e-fee"],
  OH: ["oh-card-010", "oh-card-025", "oh-card-001", "oh-card-011", "oh-card-026"],
  OR: ["or-card-026", "or-card-040", "or-card-001", "or-card-014", "or-card-041"],
  PA: ["pa-card-id", "pa-card-remote", "pa-card-eligibility", "pa-card-bond-validity", "pa-card-ack-timing"],
  RI: ["ri-card-010", "ri-card-015", "ri-card-001", "ri-card-016", "ri-card-021"],
  TX: ["tx-card-015", "tx-card-020", "tx-card-001", "tx-card-006", "tx-card-021"],
  UT: ["ut-card-010", "ut-card-028", "ut-card-011", "ut-card-029", "ut-card-041"],
  VT: ["vt-card-008", "vt-card-038", "vt-card-009", "vt-card-017", "vt-card-039"],
  WI: ["wi-card-010", "wi-card-020", "wi-card-001", "wi-card-021", "wi-card-031"],
  WY: ["wy-card-020", "wy-card-030", "wy-card-001", "wy-card-021", "wy-card-031"],
};

export function fixedStudyCardSample<Card extends { id: string }>(state: StateCode, cards: readonly Card[]) {
  const byId = new Map(cards.map(card => [card.id, card]));
  const selected = sampleIds[state].flatMap(id => {
    const card = byId.get(id);
    return card ? [card] : [];
  });
  if (selected.length === STUDY_CARD_SAMPLE_COUNT) return selected;

  // If a card is retired, use a deterministic fallback from the remaining catalog.
  const selectedIds = new Set(selected.map(card => card.id));
  const remaining = cards.filter(card => !selectedIds.has(card.id)).sort((a, b) => a.id.localeCompare(b.id, "en"));
  return [...selected, ...remaining].slice(0, STUDY_CARD_SAMPLE_COUNT);
}

type RuleCard = Pick<PublicStudyCard, "id" | "title" | "front" | "rule" | "boundary" | "mixup" | "sourceUrl"> & {
  study: string;
  rule: string;
  source: string;
};

export function toPublicRuleCards(cards: readonly RuleCard[]): PublicStudyCard[] {
  return cards.map(({ id, study, title, front, rule, boundary, mixup, source, sourceUrl }) => ({
    id,
    topic: study,
    title,
    front,
    back: rule,
    rule,
    boundary,
    mixup,
    sourceLabel: source,
    sourceUrl,
    locked: false,
    pending: false,
  }));
}
