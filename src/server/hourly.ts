import { redis } from '@devvit/web/server';
import type { DailyQuestion, Theme } from '../shared/types';
import { THEME_LABELS } from '../shared/types';
import { formatHourId, getHourEndTimestamp, questionIdForHour } from '../shared/hourly';
import { getWeekTheme } from './questions';
import { popNextFallbackQuestion } from './queue';

const ARCHIVE_INDEX_KEY = 'question:archive:index';
const CURRENT_KEY = 'question:today';

export interface CommentPromotion {
  text: string;
  promotedFromCommentId: string;
  promotedByUsername: string;
}

function emptyDistribution(): number[] {
  return Array.from({ length: 101 }, () => 0);
}

export async function getCurrentQuestionRaw(): Promise<DailyQuestion | null> {
  const raw = await redis.get(CURRENT_KEY);
  return raw ? (JSON.parse(raw) as DailyQuestion) : null;
}

export async function archiveQuestion(question: DailyQuestion): Promise<void> {
  const archived = { ...question, status: 'archived' as const };
  await redis.set(`question:archive:${question.id}`, JSON.stringify(archived));

  const indexRaw = await redis.get(ARCHIVE_INDEX_KEY);
  const index: string[] = indexRaw ? (JSON.parse(indexRaw) as string[]) : [];
  if (!index.includes(question.id)) {
    index.unshift(question.id);
    await redis.set(ARCHIVE_INDEX_KEY, JSON.stringify(index.slice(0, 48)));
  }
}

export async function getArchivedQuestion(id: string): Promise<DailyQuestion | null> {
  const raw = await redis.get(`question:archive:${id}`);
  if (raw) return JSON.parse(raw) as DailyQuestion;
  const live = await getCurrentQuestionRaw();
  if (live && live.id === id) return live;
  return null;
}

export async function getHistoryIds(): Promise<string[]> {
  const indexRaw = await redis.get(ARCHIVE_INDEX_KEY);
  return indexRaw ? (JSON.parse(indexRaw) as string[]) : [];
}

/**
 * Creates the next live question. Normally pulls from the Redis-backed fallback queue
 * (see queue.ts). If `promotion` is given (a "Q:" comment that crossed the upvote
 * threshold — see comments.ts), that text is used instead and the question gets a
 * unique id suffixed with the promotion token, since it may occur mid-hour and must not
 * collide with the hour's base id (which may already be archived).
 */
export async function createHourlyQuestion(
  now = new Date(),
  promotion?: CommentPromotion
): Promise<DailyQuestion> {
  const hourId = formatHourId(now);
  let text: string;
  let difficulty: DailyQuestion['difficulty'] = 'medium';
  let themeKey: Theme = getWeekTheme(now);
  let leftLabel = 'Not at all';
  let rightLabel = 'Absolutely';
  let isAgainstHive = false;

  if (promotion) {
    text = promotion.text;
  } else {
    const seed = await popNextFallbackQuestion();
    text = seed.text;
    difficulty = seed.difficulty;
    themeKey = seed.theme;
    leftLabel = seed.leftLabel ?? leftLabel;
    rightLabel = seed.rightLabel ?? rightLabel;
    isAgainstHive = seed.isAgainstHive ?? false;
  }

  const question: DailyQuestion = {
    id: promotion ? `q_${hourId}_p${Date.now().toString(36)}` : questionIdForHour(now),
    text,
    difficulty,
    theme: THEME_LABELS[themeKey],
    themeKey,
    revealAt: getHourEndTimestamp(now),
    createdAt: now.getTime(),
    leftLabel,
    rightLabel,
    isAgainstHive,
    status: 'live',
    hourId,
  };
  if (promotion) {
    question.promotedFromCommentId = promotion.promotedFromCommentId;
    question.promotedByUsername = promotion.promotedByUsername;
  }

  await redis.set(CURRENT_KEY, JSON.stringify(question));
  await redis.set(`distribution:${question.id}`, JSON.stringify(emptyDistribution()));
  return question;
}

/**
 * Lazy, idempotent rotation check — safe to call from both the recurring scheduler job
 * and any incoming request. Compares hourId (not exact id) against the current UTC
 * hour, so a mid-hour comment-promoted question (which has a suffixed id) is correctly
 * recognized as still "current" until the hour actually rolls over.
 */
export async function ensureHourlyQuestion(): Promise<DailyQuestion> {
  const currentHourId = formatHourId();
  const existing = await getCurrentQuestionRaw();

  if (existing) {
    if (existing.hourId === currentHourId) return existing;
    await archiveQuestion(existing);
  }

  return createHourlyQuestion();
}

/**
 * Immediately jumps the queue: archives whatever is currently live and creates a new
 * live question from a promoted "Q:" comment. Called from the comment-poll scheduler
 * job (see comments.ts) once a candidate crosses the upvote threshold.
 */
export async function promoteCommentQuestion(
  promotion: CommentPromotion,
  now = new Date()
): Promise<DailyQuestion> {
  const current = await getCurrentQuestionRaw();
  if (current) await archiveQuestion(current);
  return createHourlyQuestion(now, promotion);
}
