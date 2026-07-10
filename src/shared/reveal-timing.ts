/** How long after the window opens each user may unlock reveal (stagger spread). */
export const REVEAL_STAGGER_WINDOW_MS = 45 * 60 * 1000;

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Deterministic per-user reveal time within [windowStart, windowStart + window). */
export function computeUserRevealAt(
  questionId: string,
  username: string,
  windowStart: number,
  windowMs = REVEAL_STAGGER_WINDOW_MS
): number {
  const key = `${questionId}:${username.toLowerCase()}`;
  const offset = hashString(key) % windowMs;
  return windowStart + offset;
}

export function isUserRevealReady(userRevealAt: number, now = Date.now()): boolean {
  return now >= userRevealAt;
}
