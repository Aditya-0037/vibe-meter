import { context, reddit, redis } from '@devvit/web/server';
import type { NextQuestionCandidate } from '../shared/types';
import { isContentAllowed } from './questions';
import { getCurrentQuestionRaw, promoteCommentQuestion } from './hourly';

/**
 * Reddit comment override: a comment starting with "Q:" is treated as a proposed
 * question. Once it crosses PROMOTION_UPVOTE_THRESHOLD score, it immediately jumps the
 * queue (triggers an early rotation) rather than waiting for the next scheduled hourly
 * rotation — "jumps the queue" reads as urgency, not "next in line".
 */
export const QUESTION_COMMENT_PREFIX = 'Q:';
export const PROMOTION_UPVOTE_THRESHOLD = 10;
const MIN_QUESTION_LEN = 10;
const MAX_QUESTION_LEN = 140;

const POST_ID_KEY = 'post:main:id';
const TRACKED_KEY = 'comments:tracked';
const PROMOTED_IDS_KEY = 'comments:promoted';

export async function setMainPostId(postId: string): Promise<void> {
  await redis.set(POST_ID_KEY, postId);
}

export async function getMainPostId(): Promise<string | null> {
  return (await redis.get(POST_ID_KEY)) ?? null;
}

/** Opportunistically captures the post id from request context, as a fallback in case
 * post creation didn't run through createPost() (e.g. app installed before this
 * feature existed). Cheap no-op once the id is already known. */
export async function captureMainPostIdFromContext(): Promise<void> {
  const id = context.postId;
  if (!id) return;
  const existing = await getMainPostId();
  if (existing !== id) await setMainPostId(id);
}

function extractQuestionText(body: string): string | null {
  const trimmed = body.trim();
  if (!trimmed.toUpperCase().startsWith(QUESTION_COMMENT_PREFIX)) return null;
  const text = trimmed.slice(QUESTION_COMMENT_PREFIX.length).trim();
  if (text.length < MIN_QUESTION_LEN || text.length > MAX_QUESTION_LEN) return null;
  if (!isContentAllowed(text)) return null;
  return text;
}

async function getPromotedIds(): Promise<Set<string>> {
  const raw = await redis.get(PROMOTED_IDS_KEY);
  return new Set(raw ? (JSON.parse(raw) as string[]) : []);
}

async function markCommentPromoted(commentId: string): Promise<void> {
  const ids = await getPromotedIds();
  ids.add(commentId);
  await redis.set(PROMOTED_IDS_KEY, JSON.stringify([...ids].slice(-200)));
}

export async function getTrackedCandidates(): Promise<NextQuestionCandidate[]> {
  const raw = await redis.get(TRACKED_KEY);
  return raw ? (JSON.parse(raw) as NextQuestionCandidate[]) : [];
}

/**
 * Polls comments on the game post for "Q:"-prefixed suggestions and promotes the
 * highest-scoring one past the threshold, if any. Runs on a scheduler cadence (see
 * devvit.json `scheduler.tasks.commentPoll`, every 5 minutes) rather than per-request:
 * comment listings are a real Reddit API call and votes don't need sub-minute
 * freshness for this mechanic, so 5 minutes balances responsiveness against API load.
 */
export async function pollCommentOverride(): Promise<void> {
  const postId = await getMainPostId();
  if (!postId) return;

  const promotedIds = await getPromotedIds();
  const comments = await reddit
    .getComments({ postId: postId as `t3_${string}`, limit: 100, pageSize: 100, sort: 'top' })
    .all();

  const candidates: NextQuestionCandidate[] = [];
  for (const comment of comments) {
    if (promotedIds.has(comment.id)) continue;
    if (comment.removed || comment.spam) continue;
    const text = extractQuestionText(comment.body);
    if (!text) continue;
    candidates.push({
      commentId: comment.id,
      author: comment.authorName,
      text,
      score: comment.score,
      permalink: comment.permalink,
    });
  }
  candidates.sort((a, b) => b.score - a.score);
  await redis.set(TRACKED_KEY, JSON.stringify(candidates.slice(0, 10)));

  const winner = candidates.find((c) => c.score >= PROMOTION_UPVOTE_THRESHOLD);
  if (!winner) return;

  const current = await getCurrentQuestionRaw();
  if (current?.promotedFromCommentId === winner.commentId) return;

  await promoteCommentQuestion({
    text: winner.text,
    promotedFromCommentId: winner.commentId,
    promotedByUsername: winner.author,
  });
  await markCommentPromoted(winner.commentId);
}
