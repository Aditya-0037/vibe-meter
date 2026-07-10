import { Hono } from 'hono';
import { reddit, redis } from '@devvit/web/server';
import type {
  HistoryQuestion,
  LeaderboardEntry,
  LiveProvisionalResponse,
  LiveStatsResponse,
  NextQuestionStatusResponse,
  RevealData,
  RevealLocked,
  SubmitRequest,
  TodayResponse,
  UgcSubmitRequest,
} from '../../shared/types';
import { msUntilHourEnd } from '../../shared/hourly';
import { isUserRevealReady, computeUserRevealAt } from '../../shared/reveal-timing';
import {
  computeFinalScore,
  computeProximityScore,
  computeRank,
  computeDistributionStats,
  DIFFICULTY_MULTIPLIER,
  streakBonus,
} from '../scoring';
import { getMainPostId, getTrackedCandidates, PROMOTION_UPVOTE_THRESHOLD } from '../comments';
import {
  addUgcQuestion,
  applyRevealToStats,
  ensureTodayQuestion,
  getDistribution,
  getHistoryIds,
  getLeaderboard,
  getQuestionById,
  getStats,
  getSubmission,
  getTodayQuestion,
  getVibePulse,
  incrementDistribution,
  markSubmissionRevealed,
  resolveUserRevealAt,
  saveSubmission,
  updatePersonality,
  useFreezeToken,
} from '../store';
import { isContentAllowed } from '../questions';

type ErrorResponse = { status: 'error'; message: string };

export const api = new Hono();

async function username(): Promise<string> {
  const name = await reddit.getCurrentUsername();
  return name ?? 'anonymous';
}

async function buildTodayResponse(question: Awaited<ReturnType<typeof ensureTodayQuestion>>, user: string): Promise<TodayResponse> {
  const submission = await getSubmission(question.id, user);
  const stats = await getStats(user);
  const dist = await getDistribution(question.id);
  const { totalVoters } = computeDistributionStats(dist);
  const userRevealAt = await resolveUserRevealAt(question, user, submission);
  const revealReady = userRevealAt ? isUserRevealReady(userRevealAt) : false;
  const archived = Date.now() >= question.revealAt;

  const response: TodayResponse = {
    question: { ...question, status: archived ? 'archived' : 'live' },
    hasSubmitted: !!submission,
    stats,
    totalVoters,
    revealReady,
    msUntilReveal: msUntilHourEnd(),
    isArchived: archived,
  };
  if (submission) response.submission = submission;
  if (userRevealAt) response.userRevealAt = userRevealAt;
  return response;
}

api.get('/question/today', async (c) => {
  try {
    const question = await ensureTodayQuestion();
    return c.json(await buildTodayResponse(question, await username()));
  } catch (error) {
    console.error('question/today error:', error);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to load question' }, 500);
  }
});

api.get('/live/stats', async (c) => {
  try {
    const user = await username();
    const question = await getTodayQuestion();
    const submission = await getSubmission(question.id, user);
    const dist = await getDistribution(question.id);
    const { totalVoters } = computeDistributionStats(dist);

    const response: LiveStatsResponse = {
      totalVoters,
      msUntilReveal: msUntilHourEnd(),
      hasSubmitted: !!submission,
    };
    if (submission) response.userValue = submission.value;
    return c.json(response);
  } catch (error) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Live stats failed' }, 500);
  }
});

/**
 * Live provisional match % for the current, still-open question — no full reveal
 * animation, just an instantly-updating estimate. Also persists the shown value onto
 * the submission so the final reveal can compute a delta against it.
 */
api.get('/live/provisional', async (c) => {
  try {
    const user = await username();
    const question = await getTodayQuestion();
    const archived = Date.now() >= question.revealAt;
    const submission = await getSubmission(question.id, user);

    if (archived || !submission) {
      return c.json<LiveProvisionalResponse>({ available: false });
    }

    const dist = await getDistribution(question.id);
    const { median, totalVoters } = computeDistributionStats(dist);
    const provisionalValue = computeProximityScore(submission.value, median);

    submission.lastLiveProvisional = provisionalValue;
    await saveSubmission(question.id, submission);

    return c.json<LiveProvisionalResponse>({
      available: true,
      provisionalValue,
      median,
      totalVoters,
      msUntilReveal: msUntilHourEnd(),
    });
  } catch (error) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Live provisional failed' }, 500);
  }
});

/**
 * Read-only status of the Reddit comment override mechanism — real Reddit upvotes on
 * "Q:"-prefixed comments are the actual voting mechanism, so this just surfaces the
 * current leaderboard of tracked candidates (populated by the comment-poll scheduler
 * job) plus who promoted the current live question, if anyone.
 */
api.get('/next-question/status', async (c) => {
  try {
    const [candidates, postId, question] = await Promise.all([
      getTrackedCandidates(),
      getMainPostId(),
      getTodayQuestion(),
    ]);
    const response: NextQuestionStatusResponse = {
      candidates,
      threshold: PROMOTION_UPVOTE_THRESHOLD,
      postAvailable: !!postId,
    };
    if (question.promotedByUsername) response.currentPromotedBy = question.promotedByUsername;
    if (question.promotedFromCommentId) response.currentPromotedCommentId = question.promotedFromCommentId;
    return c.json(response);
  } catch (error) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to load next-question status' }, 500);
  }
});

api.get('/questions/history', async (c) => {
  try {
    const user = await username();
    const live = await getTodayQuestion();
    const ids = await getHistoryIds();
    const allIds = [live.id, ...ids.filter((id) => id !== live.id)].slice(0, 24);
    const entries: HistoryQuestion[] = [];

    for (const id of allIds) {
      const q = await getQuestionById(id);
      if (!q) continue;
      const dist = await getDistribution(q.id);
      const { totalVoters, median } = computeDistributionStats(dist);
      const sub = await getSubmission(q.id, user);
      const archived = Date.now() >= q.revealAt;
      const entry: HistoryQuestion = {
        id: q.id,
        text: q.text,
        totalVoters,
        revealAt: q.revealAt,
        isArchived: archived,
        hasSubmitted: !!sub,
      };
      if (q.promotedByUsername) entry.promotedByUsername = q.promotedByUsername;
      if (sub) {
        entry.userValue = sub.value;
        if (archived) {
          entry.median = median;
          entry.userProximity = computeProximityScore(sub.value, median);
        }
      }
      entries.push(entry);
    }
    return c.json({ questions: entries });
  } catch (error) {
    return c.json<ErrorResponse>({ status: 'error', message: 'History failed' }, 500);
  }
});

api.post('/submit', async (c) => {
  try {
    const body = await c.req.json<SubmitRequest>();
    const value = Math.round(body.value);
    const betMultiplier = body.betMultiplier;

    if (value < 0 || value > 100 || !Number.isFinite(value)) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Value must be 0–100' }, 400);
    }
    if (![1, 2, 3].includes(betMultiplier)) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Invalid bet multiplier' }, 400);
    }

    const user = await username();
    const question = body.questionId
      ? await getQuestionById(body.questionId)
      : await getTodayQuestion();
    if (!question) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Question not found' }, 404);
    }

    const existing = await getSubmission(question.id, user);
    if (existing) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Already submitted for this question' }, 409);
    }

    const archived = Date.now() >= question.revealAt;
    const submission = {
      username: user,
      value,
      betMultiplier: betMultiplier as 1 | 2 | 3,
      submittedAt: Date.now(),
      revealed: false,
      userRevealAt: archived ? Date.now() : computeUserRevealAt(question.id, user, question.revealAt),
    };

    await saveSubmission(question.id, submission);
    await incrementDistribution(question.id, value);

    return c.json({
      success: true,
      submissionId: `${question.id}:${user}`,
      userRevealAt: submission.userRevealAt,
      instantReveal: archived,
      questionId: question.id,
    });
  } catch (error) {
    console.error('submit error:', error);
    return c.json<ErrorResponse>({ status: 'error', message: 'Submit failed' }, 500);
  }
});

api.get('/reveal', async (c) => {
  try {
    const qid = c.req.query('questionId');
    const question = qid ? await getQuestionById(qid) : await getTodayQuestion();
    if (!question) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Question not found' }, 404);
    }

    const user = await username();
    const submission = await getSubmission(question.id, user);
    const dist = await getDistribution(question.id);
    const distStats = computeDistributionStats(dist);
    const { pulse } = await getVibePulse(question.id);
    const archived = Date.now() >= question.revealAt;

    const userRevealAt = await resolveUserRevealAt(question, user, submission);

    if (!archived && (!userRevealAt || !isUserRevealReady(userRevealAt))) {
      const locked: RevealLocked = {
        locked: true,
        revealAt: userRevealAt ?? question.revealAt,
        vibePulse: pulse,
        totalVoters: distStats.totalVoters,
      };
      return c.json(locked);
    }

    let proximity = 0;
    let pointsEarned = 0;
    let personalityUpdate = 'Play more to build your vibe profile';
    const userStats = await getStats(user);
    let newStreak = userStats.streak;
    let rankBefore = userStats.rank;
    let rankAfter = rankBefore;

    if (submission && !submission.revealed) {
      proximity = computeProximityScore(submission.value, distStats.median);
      pointsEarned = computeFinalScore(
        proximity,
        question.difficulty,
        submission.betMultiplier,
        userStats.streak,
        question.isAgainstHive ?? false,
        submission.value,
        distStats.median
      );

      if (archived) {
        // DECISION: replayed/archived-question submissions are informational only —
        // no streak change, no score/leaderboard contribution. Only the currently-live
        // question should build streak (protects streak integrity from farming via
        // replays). Proximity/points are still computed and shown for feedback.
        await markSubmissionRevealed(question.id, submission);
        personalityUpdate = 'Replay round — no streak or score impact';
      } else {
        const updated = await applyRevealToStats(user, question, submission, proximity, pointsEarned);
        newStreak = updated.streak;
        rankBefore = computeRank(updated.totalScore - pointsEarned);
        rankAfter = updated.rank;
        const p = updatePersonality(updated, question.themeKey, submission.value, distStats.median);
        personalityUpdate = p.update;
      }
    } else if (submission) {
      proximity = computeProximityScore(submission.value, distStats.median);
      pointsEarned = computeFinalScore(
        proximity,
        question.difficulty,
        submission.betMultiplier,
        userStats.streak,
        question.isAgainstHive ?? false,
        submission.value,
        distStats.median
      );
      newStreak = userStats.streak;
      rankBefore = userStats.rank;
      rankAfter = userStats.rank;
    }

    const closer = distStats.totalVoters > 0
      ? Math.max(0, Math.floor(distStats.totalVoters * (proximity / 100)))
      : 0;

    const reveal: RevealData = {
      locked: false,
      distribution: dist,
      median: distStats.median,
      mean: distStats.mean,
      stdDev: distStats.stdDev,
      totalVoters: distStats.totalVoters,
      userValue: submission?.value ?? null,
      userProximity: proximity,
      pointsEarned,
      betMultiplier: submission?.betMultiplier ?? 1,
      difficultyMultiplier: DIFFICULTY_MULTIPLIER[question.difficulty],
      streakBonus: streakBonus(newStreak),
      isAgainstHive: question.isAgainstHive ?? false,
      rankBefore,
      rankAfter,
      newStreak,
      personalityUpdate,
      closerThanCount: closer,
      isReplay: archived,
    };
    if (submission?.lastLiveProvisional != null) {
      reveal.liveProvisionalValue = submission.lastLiveProvisional;
      reveal.provisionalDelta = proximity - submission.lastLiveProvisional;
    }
    return c.json(reveal);
  } catch (error) {
    console.error('reveal error:', error);
    return c.json<ErrorResponse>({ status: 'error', message: 'Reveal failed' }, 500);
  }
});

api.get('/stats/me', async (c) => {
  try {
    return c.json(await getStats(await username()));
  } catch (error) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to load stats' }, 500);
  }
});

api.get('/leaderboard', async (c) => {
  try {
    const type = c.req.query('type') === 'alltime' ? 'alltime' : 'weekly';
    const limit = Math.min(parseInt(c.req.query('limit') ?? '10', 10), 50);
    const entries = await getLeaderboard(type, limit);
    const result: LeaderboardEntry[] = [];

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i]!;
      const stats = await getStats(entry.username);
      result.push({
        rank: i + 1,
        username: entry.username,
        score: entry.score,
        rankTier: stats.rank,
        streak: stats.streak,
      });
    }
    return c.json({ entries: result });
  } catch (error) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Leaderboard failed' }, 500);
  }
});

api.get('/pulse', async (c) => {
  try {
    const qid = c.req.query('questionId');
    const question = qid ? await getQuestionById(qid) : await getTodayQuestion();
    if (!question) return c.json<ErrorResponse>({ status: 'error', message: 'Not found' }, 404);
    return c.json(await getVibePulse(question.id));
  } catch (error) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Pulse failed' }, 500);
  }
});

api.post('/ugc/submit', async (c) => {
  try {
    const body = await c.req.json<UgcSubmitRequest>();
    if (body.questionText.length < 10 || body.questionText.length > 120) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Question must be 10–120 chars' }, 400);
    }
    if (!isContentAllowed(body.questionText)) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Content not allowed' }, 400);
    }
    const user = await username();
    const total = await addUgcQuestion(body.questionText, body.difficulty, body.theme, user);
    return c.json({ success: true, freezeTokensTotal: total });
  } catch (error) {
    return c.json<ErrorResponse>({ status: 'error', message: 'UGC submit failed' }, 500);
  }
});

api.post('/streak/freeze', async (c) => {
  try {
    return c.json(await useFreezeToken(await username()));
  } catch (error) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Freeze failed' }, 500);
  }
});

api.post('/seed-demo', async (c) => {
  try {
    const question = await ensureTodayQuestion();
    const dist = await getDistribution(question.id);
    for (let i = 0; i < 50; i++) {
      const value = Math.max(0, Math.min(100, Math.round(50 + (Math.random() - 0.5) * 40)));
      dist[value] = (dist[value] ?? 0) + 1;
    }
    await redis.set(`distribution:${question.id}`, JSON.stringify(dist));
    return c.json({ success: true, totalVoters: 50 });
  } catch (error) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Seed failed' }, 500);
  }
});
