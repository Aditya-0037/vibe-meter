import { Hono } from 'hono';
import { ensureHourlyQuestion } from '../hourly';
import { pollCommentOverride } from '../comments';

export const scheduler = new Hono();

/**
 * Cron-triggered every hour on the hour (UTC) — see devvit.json
 * `scheduler.tasks.hourlyRotation`. This is the guaranteed rotation: it runs regardless
 * of user traffic. ensureHourlyQuestion() is idempotent, so this is also safe to race
 * against the lazy request-triggered fallback in routes/api.ts without double-rotating.
 */
scheduler.post('/hourly-rotation', async (c) => {
  try {
    await ensureHourlyQuestion();
    return c.json({});
  } catch (error) {
    console.error('scheduled hourly-rotation failed:', error);
    return c.json({}, 500);
  }
});

/**
 * Cron-triggered every 5 minutes — see devvit.json `scheduler.tasks.commentPoll`.
 * Polls the game post's comments for "Q:"-prefixed suggestions and promotes the
 * highest-scoring one past the upvote threshold, if any (see comments.ts).
 */
scheduler.post('/comment-poll', async (c) => {
  try {
    await pollCommentOverride();
    return c.json({});
  } catch (error) {
    console.error('scheduled comment-poll failed:', error);
    return c.json({}, 500);
  }
});
