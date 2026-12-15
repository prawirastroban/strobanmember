/** Missing counters remain unranked; never invent click totals for a category. */
export const rankRecommendations = <T extends { clickCount?: number | null }>(items: T[]): T[] =>
  [...items].sort((a, b) => (b.clickCount ?? 0) - (a.clickCount ?? 0));