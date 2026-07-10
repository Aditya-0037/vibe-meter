import type { SeedQuestion, Theme } from '../shared/types';

const FOOD: SeedQuestion[] = [
  { text: 'On a scale 0–100, how much does pineapple belong on pizza?', difficulty: 'easy', theme: 'food', leftLabel: 'Never', rightLabel: 'Always' },
  { text: 'How spicy should the average curry be? (0=plain, 100=nuclear)', difficulty: 'easy', theme: 'food', leftLabel: 'Plain', rightLabel: 'Nuclear' },
  { text: 'Rate how guilty you feel eating pizza at midnight (0=no guilt, 100=crushing guilt)', difficulty: 'easy', theme: 'food' },
  { text: 'How overrated is avocado toast on a scale of 0–100?', difficulty: 'medium', theme: 'food' },
  { text: 'How much do you enjoy cilantro? (0=soap, 100=love)', difficulty: 'medium', theme: 'food' },
  { text: 'What % of people secretly prefer well-done steak?', difficulty: 'hard', theme: 'food' },
  { text: 'How acceptable is ketchup on eggs? (0=never, 100=always)', difficulty: 'medium', theme: 'food' },
  { text: 'Rate brunch culture on a cringe scale 0–100', difficulty: 'medium', theme: 'food' },
  { text: 'How much does food need to be Instagram-worthy before you eat it?', difficulty: 'easy', theme: 'food' },
  { text: 'How much do you trust gas station sushi? (0=never, 100=absolutely)', difficulty: 'hard', theme: 'food' },
  { text: 'How sweet should bubble tea be? (0=unsweetened, 100=diabetes)', difficulty: 'easy', theme: 'food' },
  { text: 'Rate how overrated truffle oil is (0=fine, 100=complete scam)', difficulty: 'medium', theme: 'food' },
  { text: 'How much do you enjoy cooking vs ordering takeout? (0=always order, 100=always cook)', difficulty: 'easy', theme: 'food' },
  { text: 'How acceptable is eating cereal for dinner? (0=never, 100=regularly)', difficulty: 'easy', theme: 'food' },
  { text: 'How much does pineapple on pizza divide friendships? (0=not at all, 100=dealbreaker)', difficulty: 'medium', theme: 'food' },
  { text: 'Rate how much you care about organic labels (0=ignore, 100=only organic)', difficulty: 'medium', theme: 'food' },
  { text: 'How spicy is too spicy? (0=never too spicy, 100=mild is too much)', difficulty: 'medium', theme: 'food' },
  { text: 'How much do you enjoy meal prep Sunday? (0=hate it, 100=love it)', difficulty: 'easy', theme: 'food' },
  { text: 'How overrated are food delivery apps? (0=essential, 100=overrated)', difficulty: 'medium', theme: 'food' },
  { text: '⚡ Vibe Breaker: What % secretly enjoy gas station hot dogs?', difficulty: 'hard', theme: 'food', isAgainstHive: true },
];

const MONEY: SeedQuestion[] = [
  { text: 'On a scale 0–100, how much does money actually buy happiness?', difficulty: 'hard', theme: 'money' },
  { text: 'How guilty do you feel spending on luxuries? (0=never, 100=always)', difficulty: 'medium', theme: 'money' },
  { text: 'What % of people check their bank account daily?', difficulty: 'medium', theme: 'money' },
  { text: 'How much should you tip at restaurants? (0=0%, 100=30%+)', difficulty: 'easy', theme: 'money' },
  { text: 'Rate how stressful student loan debt feels (0=fine, 100=crushing)', difficulty: 'medium', theme: 'money' },
  { text: 'How much do you trust cryptocurrency? (0=scam, 100=future)', difficulty: 'hard', theme: 'money' },
  { text: 'How important is a six-figure salary to happiness? (0=not at all, 100=essential)', difficulty: 'medium', theme: 'money' },
  { text: 'What % of people have lied on their CV at least once?', difficulty: 'hard', theme: 'money' },
  { text: 'How much do you enjoy budgeting? (0=hate it, 100=love spreadsheets)', difficulty: 'easy', theme: 'money' },
  { text: 'Rate subscription fatigue (0=fine, 100=overwhelmed)', difficulty: 'easy', theme: 'money' },
  { text: 'How acceptable is splitting bills evenly regardless of what you ordered?', difficulty: 'medium', theme: 'money' },
  { text: 'How much does brand name matter when shopping? (0=never, 100=always)', difficulty: 'medium', theme: 'money' },
  { text: 'How much do you worry about retirement savings? (0=never, 100=constantly)', difficulty: 'medium', theme: 'money' },
  { text: 'Rate buy-now-pay-later services (0=avoid, 100=use regularly)', difficulty: 'medium', theme: 'money' },
  { text: 'How much would you pay for a perfect work-life balance? (0=nothing, 100=everything)', difficulty: 'hard', theme: 'money' },
  { text: 'How overrated is the FIRE movement? (0=great, 100=overhyped)', difficulty: 'hard', theme: 'money' },
  { text: 'How much do sales/discounts influence your purchases? (0=never, 100=always wait)', difficulty: 'easy', theme: 'money' },
  { text: 'How acceptable is asking friends to Venmo you $3?', difficulty: 'medium', theme: 'money' },
  { text: 'Rate how much inflation anxiety affects daily life (0=none, 100=constant)', difficulty: 'medium', theme: 'money' },
  { text: '⚡ Vibe Breaker: What % think $100k/year is "rich"?', difficulty: 'hard', theme: 'money', isAgainstHive: true },
];

const SOCIAL: SeedQuestion[] = [
  { text: 'On a scale 0–100, how much do you enjoy Friday afternoons?', difficulty: 'easy', theme: 'social' },
  { text: 'Rate how cringe it is to reply to a group chat 3 days late', difficulty: 'medium', theme: 'social' },
  { text: 'How much do you enjoy small talk? (0=hate it, 100=love it)', difficulty: 'easy', theme: 'social' },
  { text: 'What % of WFH workers actually work during peak hours?', difficulty: 'medium', theme: 'social' },
  { text: 'How acceptable is ghosting someone after one date? (0=never, 100=fine)', difficulty: 'hard', theme: 'social' },
  { text: 'Rate how much you enjoy parties (0=avoid, 100=life of party)', difficulty: 'easy', theme: 'social' },
  { text: 'How much do you overthink text message replies? (0=never, 100=always)', difficulty: 'medium', theme: 'social' },
  { text: 'How cringe are LinkedIn hustle posts? (0=fine, 100=unbearable)', difficulty: 'medium', theme: 'social' },
  { text: 'How much do you enjoy being the planner in your friend group?', difficulty: 'medium', theme: 'social' },
  { text: 'Rate how acceptable it is to cancel plans last minute (0=never, 100=fine)', difficulty: 'medium', theme: 'social' },
  { text: 'How much do you enjoy meeting new people? (0=draining, 100=energizing)', difficulty: 'easy', theme: 'social' },
  { text: 'How acceptable is using your phone at the dinner table?', difficulty: 'easy', theme: 'social' },
  { text: 'Rate how much you care about follower counts (0=ignore, 100=obsess)', difficulty: 'medium', theme: 'social' },
  { text: 'How much do you enjoy office gossip? (0=avoid, 100=love it)', difficulty: 'medium', theme: 'social' },
  { text: 'How cringe is posting your Spotify Wrapped? (0=fun, 100=cringe)', difficulty: 'easy', theme: 'social' },
  { text: 'How acceptable is double-texting? (0=never, 100=fine)', difficulty: 'medium', theme: 'social' },
  { text: 'Rate how much introverts enjoy "mandatory fun" at work (0=hate, 100=love)', difficulty: 'medium', theme: 'social' },
  { text: 'How much do you enjoy networking events? (0=avoid, 100=thrive)', difficulty: 'medium', theme: 'social' },
  { text: 'How acceptable is leaving a voice note instead of texting?', difficulty: 'medium', theme: 'social' },
  { text: '⚡ Vibe Breaker: What % of Redditors secretly enjoy Mondays?', difficulty: 'hard', theme: 'social', isAgainstHive: true },
];

const TECH: SeedQuestion[] = [
  { text: 'How much do you trust AI to write your emails? (0=never, 100=always)', difficulty: 'medium', theme: 'tech' },
  { text: 'Rate how addicted you are to your phone (0=not at all, 100=constantly)', difficulty: 'easy', theme: 'tech' },
  { text: 'How overrated is the metaverse? (0=future, 100=dead)', difficulty: 'hard', theme: 'tech' },
  { text: 'How much screen time is too much? (0=unlimited fine, 100=any is too much)', difficulty: 'medium', theme: 'tech' },
  { text: 'Rate how much you enjoy learning new apps (0=avoid, 100=love)', difficulty: 'easy', theme: 'tech' },
  { text: 'How acceptable is using ChatGPT for homework? (0=cheating, 100=fine)', difficulty: 'hard', theme: 'tech' },
  { text: 'How much do dark mode preferences define your personality? (0=not at all, 100=completely)', difficulty: 'easy', theme: 'tech' },
  { text: 'Rate how much you worry about data privacy (0=never, 100=paranoid)', difficulty: 'medium', theme: 'tech' },
  { text: 'How overrated are smart home devices? (0=essential, 100=useless)', difficulty: 'medium', theme: 'tech' },
  { text: 'How much do you enjoy remote work vs office? (0=office only, 100=remote only)', difficulty: 'easy', theme: 'tech' },
  { text: 'Rate TikTok algorithm quality (0=trash, 100=perfect)', difficulty: 'medium', theme: 'tech' },
  { text: 'How acceptable is having 200 browser tabs open?', difficulty: 'easy', theme: 'tech' },
  { text: 'How much do you trust password managers? (0=never, 100=essential)', difficulty: 'medium', theme: 'tech' },
  { text: 'Rate how much notifications stress you out (0=fine, 100=overwhelming)', difficulty: 'easy', theme: 'tech' },
  { text: 'How overrated is wireless charging? (0=essential, 100=pointless)', difficulty: 'easy', theme: 'tech' },
  { text: 'How much do you enjoy tech unboxing videos? (0=never, 100=always)', difficulty: 'easy', theme: 'tech' },
  { text: 'Rate how acceptable it is to use AI-generated profile pictures', difficulty: 'hard', theme: 'tech' },
  { text: 'How much do you read terms of service? (0=never, 100=always)', difficulty: 'medium', theme: 'tech' },
  { text: 'How acceptable is using a VPN for everything?', difficulty: 'medium', theme: 'tech' },
  { text: '⚡ Vibe Breaker: What % still use fax machines regularly?', difficulty: 'hard', theme: 'tech', isAgainstHive: true },
];

const GENERAL: SeedQuestion[] = [
  { text: 'Estimate: what % of Reddit users have never touched grass this month?', difficulty: 'hard', theme: 'general' },
  { text: 'How much do you enjoy rainy days? (0=hate, 100=love)', difficulty: 'easy', theme: 'general' },
  { text: 'Rate how much you believe in horoscopes (0=never, 100=completely)', difficulty: 'medium', theme: 'general' },
  { text: 'How acceptable is rewatching the same comfort show? (0=never, 100=always)', difficulty: 'easy', theme: 'general' },
  { text: 'How much do you enjoy waking up early? (0=hate it, 100=love it)', difficulty: 'easy', theme: 'general' },
  { text: 'Rate how much you trust the news media (0=none, 100=complete trust)', difficulty: 'hard', theme: 'general' },
  { text: 'How much do you enjoy exercise? (0=avoid, 100=love it)', difficulty: 'easy', theme: 'general' },
  { text: 'How acceptable is talking to yourself out loud? (0=never, 100=constantly)', difficulty: 'easy', theme: 'general' },
  { text: 'Rate how much climate anxiety affects daily life (0=none, 100=constant)', difficulty: 'hard', theme: 'general' },
  { text: 'How much do you enjoy cleaning? (0=hate, 100=therapeutic)', difficulty: 'easy', theme: 'general' },
  { text: 'How acceptable is wearing pajamas all day on weekends?', difficulty: 'easy', theme: 'general' },
  { text: 'Rate how much you enjoy podcasts vs music (0=music only, 100=podcasts only)', difficulty: 'easy', theme: 'general' },
  { text: 'How much do superstitions affect your behavior? (0=none, 100=always)', difficulty: 'medium', theme: 'general' },
  { text: 'How acceptable is crying during movies? (0=never, 100=always)', difficulty: 'easy', theme: 'general' },
  { text: 'Rate how much you enjoy being alone (0=avoid, 100=prefer it)', difficulty: 'medium', theme: 'general' },
  { text: 'How much do you believe people are generally good? (0=cynical, 100=optimistic)', difficulty: 'medium', theme: 'general' },
  { text: 'How acceptable is taking a mental health day without telling anyone?', difficulty: 'medium', theme: 'general' },
  { text: 'Rate how much nostalgia influences your choices (0=never, 100=always)', difficulty: 'medium', theme: 'general' },
  { text: 'How much do you enjoy surprises? (0=hate, 100=love)', difficulty: 'easy', theme: 'general' },
  { text: '⚡ Vibe Breaker: What % prefer winter over summer?', difficulty: 'medium', theme: 'general', isAgainstHive: true },
];

export const SEED_QUESTIONS: SeedQuestion[] = [
  ...FOOD,
  ...MONEY,
  ...SOCIAL,
  ...TECH,
  ...GENERAL,
];

export const THEME_CYCLE: Theme[] = ['food', 'money', 'social', 'tech', 'general'];

export function getWeekTheme(date = new Date()): Theme {
  const start = new Date(date.getFullYear(), 0, 1);
  const days = Math.floor((date.getTime() - start.getTime()) / 86400000);
  const week = Math.floor(days / 7);
  return THEME_CYCLE[week % THEME_CYCLE.length]!;
}

export function getQuestionsForTheme(theme: Theme): SeedQuestion[] {
  return SEED_QUESTIONS.filter((q) => q.theme === theme);
}

export function pickDailyQuestion(date = new Date()): SeedQuestion {
  const theme = getWeekTheme(date);
  const pool = getQuestionsForTheme(theme);
  const dayOfYear = Math.floor(
    (date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86400000
  );
  return pool[dayOfYear % pool.length] ?? SEED_QUESTIONS[dayOfYear % SEED_QUESTIONS.length]!;
}

export function formatDateId(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function todayISO(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getRevealTimestamp(date = new Date()): number {
  const reveal = new Date(date);
  reveal.setUTCHours(18, 0, 0, 0);
  if (reveal.getTime() <= date.getTime()) {
    reveal.setTime(date.getTime() + 5 * 60 * 1000);
  }
  return reveal.getTime();
}

export function getWeekId(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

const BLOCKED_WORDS = ['slur1', 'explicit'];

export function isContentAllowed(text: string): boolean {
  const lower = text.toLowerCase();
  return !BLOCKED_WORDS.some((w) => lower.includes(w)) && text.trim().length >= 10;
}
