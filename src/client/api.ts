import type {
  HistoryQuestion,
  LeaderboardEntry,
  LiveProvisionalResponse,
  LiveStatsResponse,
  NextQuestionStatusResponse,
  PulseResponse,
  RevealData,
  RevealLocked,
  SubmitRequest,
  TodayResponse,
  UgcSubmitRequest,
  UserStats,
} from '../shared/types';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error((err as { message?: string }).message ?? 'Request failed');
  }
  return res.json() as Promise<T>;
}

export async function getToday(): Promise<TodayResponse> {
  return fetchJson('/api/question/today');
}

export async function getLiveStats(): Promise<LiveStatsResponse> {
  return fetchJson('/api/live/stats');
}

export async function getLiveProvisional(): Promise<LiveProvisionalResponse> {
  return fetchJson('/api/live/provisional');
}

export async function getNextQuestionStatus(): Promise<NextQuestionStatusResponse> {
  return fetchJson('/api/next-question/status');
}

export async function getHistory(): Promise<{ questions: HistoryQuestion[] }> {
  return fetchJson('/api/questions/history');
}

export async function submitAnswer(body: SubmitRequest): Promise<{
  success: boolean;
  submissionId: string;
  userRevealAt: number;
  instantReveal?: boolean;
  questionId: string;
}> {
  return fetchJson('/api/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function getReveal(questionId?: string): Promise<RevealData | RevealLocked> {
  const q = questionId ? `?questionId=${encodeURIComponent(questionId)}` : '';
  return fetchJson(`/api/reveal${q}`);
}

export async function getStats(): Promise<UserStats> {
  return fetchJson('/api/stats/me');
}

export async function getLeaderboard(
  type: 'weekly' | 'alltime',
  limit = 10
): Promise<{ entries: LeaderboardEntry[] }> {
  return fetchJson(`/api/leaderboard?type=${type}&limit=${limit}`);
}

export async function getPulse(questionId?: string): Promise<PulseResponse> {
  const q = questionId ? `?questionId=${encodeURIComponent(questionId)}` : '';
  return fetchJson(`/api/pulse${q}`);
}

export async function submitUgc(body: UgcSubmitRequest): Promise<{ success: boolean; freezeTokensTotal: number }> {
  return fetchJson('/api/ugc/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function freezeStreak(): Promise<{ success: boolean; tokensRemaining: number }> {
  return fetchJson('/api/streak/freeze', { method: 'POST' });
}

export interface GameState {
  today: TodayResponse | null;
  reveal: RevealData | null;
  activeQuestionId: string | null;
  isArchiveMode: boolean;
}

export const gameState: GameState = {
  today: null,
  reveal: null,
  activeQuestionId: null,
  isArchiveMode: false,
};

export async function ensureToday(force = false): Promise<TodayResponse> {
  if (gameState.today && !force) return gameState.today;
  gameState.today = await getToday();
  if (!gameState.activeQuestionId) {
    gameState.activeQuestionId = gameState.today.question.id;
  }
  return gameState.today;
}

export function setActiveQuestion(id: string, archive = false) {
  gameState.activeQuestionId = id;
  gameState.isArchiveMode = archive;
}

export function clearActiveQuestion() {
  gameState.activeQuestionId = gameState.today?.question.id ?? null;
  gameState.isArchiveMode = false;
}
