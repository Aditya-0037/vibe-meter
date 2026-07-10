import { redis } from '@devvit/web/server';
import type {
  DailyQuestion,
  Theme,
  UserStats,
  UserSubmission,
} from '../shared/types';
import {
  archiveQuestion,
  createHourlyQuestion,
  ensureHourlyQuestion,
  getArchivedQuestion,
  getHistoryIds,
} from './hourly';
import { captureMainPostIdFromContext } from './comments';
import { getWeekId, todayISO } from './questions';
import { computeUserRevealAt } from '../shared/reveal-timing';
import { isQuestionArchived } from '../shared/hourly';
import {
  computeDistributionStats,
  computeRank,
  computeVibePulse,
} from './scoring';

function emptyDistribution(): number[] {
  return Array.from({ length: 101 }, () => 0);
}

function defaultStats(username: string): UserStats {
  return {
    username,
    totalScore: 0,
    streak: 0,
    longestStreak: 0,
    freezeTokens: 0,
    rank: 'drone',
    gamesPlayed: 0,
    avgProximity: 0,
    betHistory: [],
    personalityData: {
      foodAvg: 0,
      moneyAvg: 0,
      socialAvg: 0,
      techAvg: 0,
      generalAvg: 0,
    },
    personalityDirection: {
      food: 0,
      money: 0,
      social: 0,
      tech: 0,
      general: 0,
    },
    lastPlayedDate: '',
  };
}

export async function ensureTodayQuestion(): Promise<DailyQuestion> {
  // Opportunistic fallback in case the game post's id wasn't captured at creation time
  // (e.g. app installed before this feature existed). Cheap once already known.
  try {
    await captureMainPostIdFromContext();
  } catch {
    /* non-critical */
  }
  return ensureHourlyQuestion();
}

export async function rotateDailyQuestion(): Promise<DailyQuestion> {
  return createHourlyQuestion();
}

export async function getTodayQuestion(): Promise<DailyQuestion> {
  return ensureTodayQuestion();
}

export async function getDistribution(questionId: string): Promise<number[]> {
  const raw = await redis.get(`distribution:${questionId}`);
  if (!raw) return emptyDistribution();
  return JSON.parse(raw) as number[];
}

export async function incrementDistribution(questionId: string, value: number): Promise<void> {
  const dist = await getDistribution(questionId);
  dist[value] = (dist[value] ?? 0) + 1;
  await redis.set(`distribution:${questionId}`, JSON.stringify(dist));
}

export async function getSubmission(
  questionId: string,
  username: string
): Promise<UserSubmission | null> {
  const raw = await redis.get(`submission:${questionId}:${username}`);
  return raw ? (JSON.parse(raw) as UserSubmission) : null;
}

export async function saveSubmission(
  questionId: string,
  submission: UserSubmission
): Promise<void> {
  await redis.set(
    `submission:${questionId}:${submission.username}`,
    JSON.stringify(submission)
  );
}

/** Resolve personal reveal time. Archived questions reveal instantly. */
export async function resolveUserRevealAt(
  question: DailyQuestion,
  username: string,
  submission: UserSubmission | null
): Promise<number | null> {
  if (!submission) return null;
  if (submission.userRevealAt) return submission.userRevealAt;

  const archived = isQuestionArchived(question.revealAt);
  const userRevealAt = archived
    ? submission.submittedAt
    : computeUserRevealAt(question.id, username, question.revealAt);

  submission.userRevealAt = userRevealAt;
  await saveSubmission(question.id, submission);
  return userRevealAt;
}

export async function getQuestionById(id: string): Promise<DailyQuestion | null> {
  const live = await getTodayQuestion();
  if (live.id === id) return live;
  return getArchivedQuestion(id);
}

export { archiveQuestion, getArchivedQuestion, getHistoryIds, ensureHourlyQuestion };

export async function getStats(username: string): Promise<UserStats> {
  const raw = await redis.get(`stats:${username}`);
  if (!raw) return defaultStats(username);
  const stats = JSON.parse(raw) as UserStats;
  if (!stats.personalityDirection) {
    stats.personalityDirection = {
      food: 0,
      money: 0,
      social: 0,
      tech: 0,
      general: 0,
    };
  }
  return stats;
}

export async function saveStats(stats: UserStats): Promise<void> {
  await redis.set(`stats:${stats.username}`, JSON.stringify(stats));
}

export async function updateStreak(stats: UserStats, today: string): Promise<UserStats> {
  if (stats.lastPlayedDate === today) return stats;

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  if (stats.lastPlayedDate === yesterdayStr || stats.streakProtectedToday) {
    stats.streak += 1;
  } else if (stats.lastPlayedDate && stats.lastPlayedDate !== today) {
    stats.streak = 1;
  } else {
    stats.streak = 1;
  }

  stats.longestStreak = Math.max(stats.longestStreak, stats.streak);
  stats.lastPlayedDate = today;
  stats.streakProtectedToday = false;
  return stats;
}

export async function updateLeaderboards(
  username: string,
  points: number,
  totalScore: number
): Promise<void> {
  const weekId = getWeekId();
  await redis.zIncrBy(`leaderboard:weekly:${weekId}`, username, points);
  await redis.zAdd('leaderboard:alltime', { member: username, score: totalScore });
}

export async function getLeaderboard(
  type: 'weekly' | 'alltime',
  limit: number
): Promise<Array<{ username: string; score: number }>> {
  const key =
    type === 'weekly'
      ? `leaderboard:weekly:${getWeekId()}`
      : 'leaderboard:alltime';

  const entries = await redis.zRange(key, 0, limit - 1, {
    by: 'rank',
    reverse: true,
  });

  return entries.map((e) => ({
    username: e.member,
    score: e.score,
  }));
}

export async function getVibePulse(questionId: string) {
  const dist = await getDistribution(questionId);
  const { median, stdDev } = computeDistributionStats(dist);
  return computeVibePulse(median, stdDev);
}

export async function addUgcQuestion(
  questionText: string,
  difficulty: string,
  theme: string,
  username: string
): Promise<number> {
  const raw = await redis.get('ugc:pending');
  const pending = raw ? (JSON.parse(raw) as unknown[]) : [];
  pending.unshift({ questionText, difficulty, theme, username, submittedAt: Date.now() });
  await redis.set('ugc:pending', JSON.stringify(pending));
  const stats = await getStats(username);
  stats.freezeTokens += 1;
  await saveStats(stats);
  return stats.freezeTokens;
}

export async function useFreezeToken(username: string): Promise<{ success: boolean; tokensRemaining: number }> {
  const stats = await getStats(username);
  if (stats.freezeTokens < 1) {
    return { success: false, tokensRemaining: 0 };
  }
  stats.freezeTokens -= 1;
  stats.streakProtectedToday = true;
  await saveStats(stats);
  return { success: true, tokensRemaining: stats.freezeTokens };
}

export function updatePersonality(
  stats: UserStats,
  themeKey: Theme,
  userValue: number,
  median: number
): { stats: UserStats; update: string } {
  const deviation = Math.abs(userValue - median);
  const direction = userValue - median;
  const key = `${themeKey}Avg` as keyof UserStats['personalityData'];
  const dirKey = themeKey as keyof UserStats['personalityDirection'];

  const games = stats.gamesPlayed || 1;
  stats.personalityData[key] =
    (stats.personalityData[key] * (games - 1) + deviation) / games;
  stats.personalityDirection[dirKey] =
    (stats.personalityDirection[dirKey] * (games - 1) + direction) / games;

  let update = `You lean calibrated on ${themeKey} questions`;
  if (deviation > 20) update = `You tend to go against the vibe on ${themeKey} questions`;
  else if (deviation < 8) update = `You read the ${themeKey} vibe well`;
  else if (direction > 10) update = `You skew optimistic on ${themeKey} questions`;
  else if (direction < -10) update = `You skew pessimistic on ${themeKey} questions`;

  return { stats, update };
}

/**
 * Marks a submission as revealed without touching stats/streak/leaderboard. Used for
 * replayed archived questions — see decision comment at the call site in
 * routes/api.ts's /reveal handler for why replays are informational-only.
 */
export async function markSubmissionRevealed(
  questionId: string,
  submission: UserSubmission
): Promise<void> {
  submission.revealed = true;
  await saveSubmission(questionId, submission);
}

/**
 * Applies a reveal's outcome to persistent stats: streak, score, leaderboard, rank,
 * personality profile. Intentionally only called for the currently-live question
 * (never for replayed/archived questions) — see routes/api.ts's /reveal handler.
 */
export async function applyRevealToStats(
  username: string,
  question: DailyQuestion,
  submission: UserSubmission,
  proximity: number,
  pointsEarned: number
): Promise<UserStats> {
  let stats = await getStats(username);
  stats = await updateStreak(stats, todayISO());
  stats.gamesPlayed += 1;
  stats.avgProximity =
    (stats.avgProximity * (stats.gamesPlayed - 1) + proximity) / stats.gamesPlayed;
  stats.totalScore += pointsEarned;
  stats.rank = computeRank(stats.totalScore);
  stats.betHistory = [submission.betMultiplier, ...stats.betHistory].slice(0, 20);

  const dist = await getDistribution(question.id);
  const { median } = computeDistributionStats(dist);
  updatePersonality(stats, question.themeKey, submission.value, median);

  await saveStats(stats);
  await updateLeaderboards(username, pointsEarned, stats.totalScore);

  submission.revealed = true;
  await saveSubmission(question.id, submission);

  return stats;
}
