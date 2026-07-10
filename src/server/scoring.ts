import type { Difficulty, RankTier } from '../shared/types';
import { RANK_THRESHOLDS } from '../shared/types';

export function computeProximityScore(userValue: number, median: number): number {
  const distance = Math.abs(userValue - median);
  return Math.round(100 * Math.exp(-distance / 15));
}

export const DIFFICULTY_MULTIPLIER: Record<Difficulty, number> = {
  easy: 1.0,
  medium: 1.5,
  hard: 2.0,
};

export function streakBonus(streak: number): number {
  if (streak >= 30) return 2.0;
  if (streak >= 14) return 1.75;
  if (streak >= 7) return 1.5;
  if (streak >= 3) return 1.2;
  return 1.0;
}

export function computeRank(totalScore: number): RankTier {
  if (totalScore >= RANK_THRESHOLDS.true_oracle) return 'true_oracle';
  if (totalScore >= RANK_THRESHOLDS.oracle) return 'oracle';
  if (totalScore >= RANK_THRESHOLDS.queen) return 'queen';
  if (totalScore >= RANK_THRESHOLDS.scout) return 'scout';
  if (totalScore >= RANK_THRESHOLDS.worker) return 'worker';
  return 'drone';
}

export function computeDistributionStats(distribution: number[]) {
  let totalVoters = 0;
  let sum = 0;

  for (let i = 0; i < distribution.length; i++) {
    const count = distribution[i] ?? 0;
    totalVoters += count;
    sum += i * count;
  }

  const mean = totalVoters > 0 ? sum / totalVoters : 50;

  let median = 50;
  if (totalVoters > 0) {
    const half = totalVoters / 2;
    let cumulative = 0;
    for (let i = 0; i < distribution.length; i++) {
      cumulative += distribution[i] ?? 0;
      if (cumulative >= half) {
        median = i;
        break;
      }
    }
  }

  let varianceSum = 0;
  for (let i = 0; i < distribution.length; i++) {
    const count = distribution[i] ?? 0;
    varianceSum += count * Math.pow(i - mean, 2);
  }
  const stdDev = totalVoters > 0 ? Math.sqrt(varianceSum / totalVoters) : 0;

  return { totalVoters, mean, median, stdDev };
}

export function computeVibePulse(median: number, stdDev: number): { pulse: string; intensity: 'low' | 'medium' | 'high' | 'extreme' } {
  let intensity: 'low' | 'medium' | 'high' | 'extreme';
  if (stdDev < 8) intensity = 'low';
  else if (stdDev < 15) intensity = 'medium';
  else if (stdDev < 25) intensity = 'high';
  else intensity = 'extreme';

  let pulse: string;
  if (stdDev < 8) pulse = 'Rare consensus forming...';
  else if (stdDev > 25) pulse = 'The vibe is deeply divided today';
  else if (median >= 65) pulse = 'The vibe leans warm today';
  else if (median <= 35) pulse = 'Cool currents detected';
  else pulse = 'Mixed signals across the community';

  return { pulse, intensity };
}

export function computeFinalScore(
  proximity: number,
  difficulty: Difficulty,
  betMultiplier: number,
  streak: number,
  isAgainstHive: boolean,
  userValue: number,
  median: number
): number {
  let base = proximity * DIFFICULTY_MULTIPLIER[difficulty] * betMultiplier * streakBonus(streak);
  if (isAgainstHive) {
    const distance = Math.abs(userValue - median);
    const contrarianBonus = Math.min(50, distance * 0.8);
    base += contrarianBonus * betMultiplier;
  }
  return Math.round(base);
}
