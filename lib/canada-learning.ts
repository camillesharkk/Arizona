export type CanadaAttempt = {
  id: string;
  startedAt: number;
  finishedAt: number;
  items: { questionId: string; topic: string; correct: boolean }[];
};

export type CanadaCardReview = {
  reviewedAt: number;
  dueAt: number;
  mastered: boolean;
};

export type CanadaLearning = {
  attempts: CanadaAttempt[];
  favorites: Record<string, boolean>;
  cards: Record<string, CanadaCardReview>;
  lessons: Record<string, boolean>;
};

export const emptyCanadaLearning = (): CanadaLearning => ({
  attempts: [],
  favorites: {},
  cards: {},
  lessons: {},
});

export function mergeCanadaLearning(guest: CanadaLearning, account: CanadaLearning): CanadaLearning {
  const attempts = new Map(guest.attempts.map(attempt => [attempt.id, attempt]));
  for (const attempt of account.attempts) attempts.set(attempt.id, attempt);
  const cards = { ...guest.cards };
  for (const [id, review] of Object.entries(account.cards)) {
    if (!cards[id] || cards[id].reviewedAt <= review.reviewedAt) cards[id] = review;
  }
  return {
    attempts: [...attempts.values()].sort((a, b) => b.finishedAt - a.finishedAt),
    favorites: { ...guest.favorites, ...account.favorites },
    cards,
    lessons: { ...guest.lessons, ...account.lessons },
  };
}

export function storeCanadaAttempt(current: CanadaLearning, result: CanadaAttempt): CanadaLearning {
  if (current.attempts.some(attempt => attempt.id === result.id)) return current;
  return { ...current, attempts: [...current.attempts, result].sort((a, b) => b.finishedAt - a.finishedAt) };
}

export function latestCanadaAnswers(attempts: CanadaAttempt[]) {
  const answers = new Map<string, CanadaAttempt["items"][number]>();
  for (const attempt of attempts) {
    for (const item of attempt.items) {
      if (!answers.has(item.questionId)) answers.set(item.questionId, item);
    }
  }
  return [...answers.values()];
}

export function reviewCanadaCard(previous: CanadaCardReview | undefined, mastered: boolean, now: number): CanadaCardReview {
  const day = 24 * 60 * 60 * 1000;
  const interval = previous?.mastered ? Math.max(day, previous.dueAt - previous.reviewedAt) : 0;
  return { reviewedAt: now, dueAt: now + (mastered ? Math.min(14 * day, interval * 2 || day) : 0), mastered };
}
