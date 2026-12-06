export const personalFactLimit = 20;
export const factTextLimit = 1600;

export type FactChanges = {
  edits: { original: string; text: string }[];
  added: string[];
};

export type SavedFacts = FactChanges & { revision: string };
export type FactsByChapter = Record<string, SavedFacts>;
