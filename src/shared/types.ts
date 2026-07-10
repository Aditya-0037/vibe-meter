export type Difficulty = 'easy' | 'medium' | 'hard';
export type Theme = 'food' | 'money' | 'social' | 'tech' | 'general';
export type RankTier =
  | 'drone'
  | 'worker'
  | 'scout'
  | 'queen'
  | 'oracle'
  | 'true_oracle';
export type BetMultiplier = 1 | 2 | 3;
export type PulseIntensity = 'low' | 'medium' | 'high' | 'extreme';

export type QuestionStatus = 'live' | 'archived';

export interface DailyQuestion {
  id: string;
  text: string;
  difficulty: Difficulty;
  theme: string;
  themeKey: Theme;
  revealAt: number;
  createdAt: number;
  leftLabel?: string;
  rightLabel?: string;
  isAgainstHive?: boolean;
  status?: QuestionStatus;
  hourId?: string;
  /** ID of the Reddit "Q:" comment that promoted this question, if any. */
  promotedFromCommentId?: string;
  /** Reddit username whose comment promoted this question, if any. */
  promotedByUsername?: string;
}

export interface UserSubmission {
  username: string;
  value: number;
  betMultiplier: BetMultiplier;
  submittedAt: number;
  revealed: boolean;
  /** Personal reveal unlock time — staggered within the daily window. */
  userRevealAt?: number;
  /** Last live provisional match % shown to the user before final reveal (for delta display). */
  lastLiveProvisional?: number;
}

export interface UserStats {
  username: string;
  totalScore: number;
  streak: number;
  longestStreak: number;
  freezeTokens: number;
  rank: RankTier;
  gamesPlayed: number;
  avgProximity: number;
  betHistory: number[];
  personalityData: {
    foodAvg: number;
    moneyAvg: number;
    socialAvg: number;
    techAvg: number;
    generalAvg: number;
  };
  personalityDirection: {
    food: number;
    money: number;
    social: number;
    tech: number;
    general: number;
  };
  lastPlayedDate: string;
  streakProtectedToday?: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  score: number;
  rankTier: RankTier;
  streak: number;
}

export interface RevealData {
  locked: false;
  distribution: number[];
  median: number;
  mean: number;
  stdDev: number;
  totalVoters: number;
  userValue: number | null;
  userProximity: number;
  pointsEarned: number;
  betMultiplier: BetMultiplier;
  difficultyMultiplier: number;
  streakBonus: number;
  isAgainstHive: boolean;
  rankBefore: RankTier;
  rankAfter: RankTier;
  newStreak: number;
  personalityUpdate: string;
  /** How many players you beat on proximity (social proof). */
  closerThanCount?: number;
  /** Last provisional match % shown pre-reveal, if the user watched the live estimate. */
  liveProvisionalValue?: number;
  /** finalProximity - liveProvisionalValue, shown as "Δ" in the reveal beat. */
  provisionalDelta?: number;
  /** True when this reveal is a replay of an archived question (no streak/score/leaderboard impact). */
  isReplay?: boolean;
}

export interface RevealLocked {
  locked: true;
  revealAt: number;
  vibePulse: string;
  totalVoters: number;
}

export interface SeedQuestion {
  text: string;
  difficulty: Difficulty;
  theme: Theme;
  leftLabel?: string;
  rightLabel?: string;
  isAgainstHive?: boolean;
}

export interface SubmitRequest {
  value: number;
  betMultiplier: BetMultiplier;
  /** Omit for live question; set for archive attempts. */
  questionId?: string;
}

export interface SubmitResponse {
  success: true;
  submissionId: string;
  userRevealAt: number;
}

export interface PulseResponse {
  pulse: string;
  intensity: PulseIntensity;
}

export interface UgcSubmitRequest {
  questionText: string;
  difficulty: Difficulty;
  theme: string;
}

export interface UgcSubmitResponse {
  success: true;
  freezeTokensTotal: number;
}

export interface TodayResponse {
  question: DailyQuestion;
  hasSubmitted: boolean;
  submission?: UserSubmission;
  stats: UserStats;
  totalVoters: number;
  revealReady: boolean;
  userRevealAt?: number;
  /** Milliseconds until the hour ends and winners reveal. */
  msUntilReveal?: number;
  isArchived?: boolean;
}

/** A "Q:"-prefixed Reddit comment being tracked as a candidate for the next question. */
export interface NextQuestionCandidate {
  commentId: string;
  author: string;
  text: string;
  score: number;
  permalink?: string;
}

export interface NextQuestionStatusResponse {
  candidates: NextQuestionCandidate[];
  /** Upvote score a candidate needs to reach before it jumps the queue. */
  threshold: number;
  /** Whether the app has discovered the game post to monitor comments on. */
  postAvailable: boolean;
  currentPromotedBy?: string;
  currentPromotedCommentId?: string;
}

export interface LiveProvisionalResponse {
  /** False when the question is archived, or the user hasn't submitted yet. */
  available: boolean;
  provisionalValue?: number;
  median?: number;
  totalVoters?: number;
  msUntilReveal?: number;
}

export interface HistoryQuestion {
  id: string;
  text: string;
  totalVoters: number;
  revealAt: number;
  isArchived: boolean;
  hasSubmitted: boolean;
  userValue?: number;
  userProximity?: number;
  median?: number;
  promotedByUsername?: string;
}

export interface LiveStatsResponse {
  totalVoters: number;
  msUntilReveal: number;
  hasSubmitted: boolean;
  userValue?: number;
}

export const RANK_LABELS: Record<RankTier, string> = {
  drone: '🎵 Novice',
  worker: '🎵 Tuned In',
  scout: '🎵 Resonator',
  queen: '👑 Vibe Master',
  oracle: '🔮 Oracle',
  true_oracle: '✨ True Oracle',
};

export const RANK_THRESHOLDS: Record<RankTier, number> = {
  drone: 0,
  worker: 500,
  scout: 2000,
  queen: 7500,
  oracle: 20000,
  true_oracle: 75000,
};

export function nextRankThreshold(current: RankTier): number | null {
  const order: RankTier[] = ['drone', 'worker', 'scout', 'queen', 'oracle', 'true_oracle'];
  const idx = order.indexOf(current);
  if (idx < 0 || idx >= order.length - 1) return null;
  return RANK_THRESHOLDS[order[idx + 1]!];
}

export const THEME_LABELS: Record<Theme, string> = {
  food: '🍕 Food Week',
  money: '💰 Money Week',
  social: '💬 Social Week',
  tech: '💻 Tech Week',
  general: '🌐 General Week',
};
