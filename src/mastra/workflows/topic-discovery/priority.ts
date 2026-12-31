/**
 * Priority from 1 to 10. Weights: surprise counts 0.5 per point (up to 5), each visual candidate counts 0.25
 * (up to 10 candidates, so up to 2.5), freshness counts up to 2.5 (full for a new item, one tenth of that at the
 * maximum age), and a match with a seed adds 1.
 */
export function computePriority(input: {
  surprise: number;
  visualCandidates: number;
  ageDays: number;
  maxAgeDays: number;
  seedMatched: boolean;
}): number {
  const ageFraction =
    input.maxAgeDays > 0 ? Math.min(Math.max(input.ageDays, 0), input.maxAgeDays) / input.maxAgeDays : 1;
  const score =
    0.5 * input.surprise +
    0.25 * Math.min(input.visualCandidates, 10) +
    0.25 * (10 - 9 * ageFraction) +
    (input.seedMatched ? 1 : 0);
  return Math.min(10, Math.max(1, Math.round(score)));
}
