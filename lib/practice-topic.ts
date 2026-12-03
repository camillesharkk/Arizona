export const TOPIC_PAGE_SIZE = 15;

export function topicPageOffset(index: number) {
  return Math.floor(index / TOPIC_PAGE_SIZE) * TOPIC_PAGE_SIZE;
}
