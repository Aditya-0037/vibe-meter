/**
 * Instrument-panel design tokens — do not substitute.
 *
 * ink850/ink750/hairline were bumped brighter (elevation-contrast pass) so card
 * surfaces read as visibly separate from the page background. WCAG contrast
 * ratios don't have a defined threshold for background-vs-background elevation
 * (that's a text/UI-component thing), so these were tuned for visible relative
 * luminance separation rather than a fixed ratio target:
 *   ink950 (bg)      L=0.0033
 *   ink850 (panel)   L=0.0090  → 1.11:1 vs ink950 (was 0x141220, 1.07:1)
 *   ink750 (elevated)L=0.0151  → 1.22:1 vs ink950 (was 0x1e1b2e, 1.17:1)
 *   hairline border  L=0.0380  → 1.49:1 vs ink850 (was 0x2a2740, 1.24:1)
 * Combined with the strengthened card shadow/border in createCard(), this is
 * enough for surfaces to read as distinct at a glance.
 */
export const TOKENS = {
  ink950: 0x0b0a12,
  ink850: 0x18152a,
  ink750: 0x211d3a,
  hairline: 0x36325a,
  signalViolet: 0x7c6fee,
  hiveAmber: 0xf5a623,
  hiveAmberLight: 0xffb84d,
  consensusGreen: 0x3ecf8e,
  divergenceCoral: 0xff6b6b,
};

/**
 * TEXT.low contrast audit (WCAG 2.1, sRGB relative luminance):
 *   old #5B5773 vs ink850 (0x18152A) = 2.59:1 — FAILS AA (needs 4.5:1 at the
 *     10-12px sizes it's actually used at; also fails the 3:1 large-text floor).
 *   new #837DA5 vs ink850 (0x18152A) = 4.60:1 — PASSES AA, vs ink950 = 5.09:1.
 * TEXT.low is intentionally kept off the ink750 "active card" surface (only
 * 4.17:1 there) — call sites that render tertiary text on an active/elevated
 * card use TEXT.mid instead (6.5:1+ everywhere) rather than further brightening
 * TEXT.low, which would erase the mid/low visual hierarchy.
 * TEXT.mid (#9691B0) already passes AA everywhere it's used (5.4:1–6.5:1) and
 * was left unchanged.
 */
export const TEXT = {
  high: '#EDEAF6',
  mid: '#9691B0',
  low: '#837DA5',
  ink: '#0B0A12',
  amber: '#F5A623',
  violet: '#7C6FEE',
  green: '#3ECF8E',
  coral: '#FF6B6B',
};

export const FONT = {
  display: '"Fraunces", Georgia, serif',
  body: 'Inter, system-ui, sans-serif',
  mono: '"IBM Plex Mono", ui-monospace, monospace',
};

export const TYPE = {
  question: '28px',
  section: '15px',
  body: '14px',
  caption: '12px',
  micro: '10px',
  dialReading: '48px',
  score: '36px',
};

export const EASE = {
  ui: 'Cubic.easeOut',
  revealSweep: 'Cubic.easeOut',
};

export const COLORS = {
  bg: TOKENS.ink950,
  panel: TOKENS.ink850,
  panelElevated: TOKENS.ink750,
  border: TOKENS.hairline,
  brand: TOKENS.signalViolet,
  action: TOKENS.hiveAmber,
  success: TOKENS.consensusGreen,
  danger: TOKENS.divergenceCoral,
  gold: TOKENS.hiveAmber,
  primary: TOKENS.signalViolet,
  primaryLight: TOKENS.hiveAmberLight,
  primaryDark: TOKENS.hiveAmber,
};

export const RADIUS = { card: 20, btn: 12, sm: 8 };
export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 720;
export const LAYOUT = { padX: 24, headerH: 56, contentTop: 72, maxTextW: 400 };

/** Singular/plural for voter count */
export function mindsSpoken(n: number): string {
  if (n === 0) return 'No minds have spoken yet';
  if (n === 1) return '1 mind has spoken so far';
  return `${n.toLocaleString()} minds have spoken`;
}

/** Streak display copy */
export function streakLabel(n: number): string {
  if (n <= 0) return '0-day streak · vote today to start one';
  return `${n}-day streak`;
}

/** Gap label for reveal */
export function gapVerdict(gap: number): { label: string; color: string; fill: number } {
  if (gap < 8) return { label: 'IN THE HIVE', color: TEXT.green, fill: TOKENS.consensusGreen };
  if (gap > 25) return { label: 'AGAINST THE HIVE', color: TEXT.coral, fill: TOKENS.divergenceCoral };
  return { label: 'CLOSE CALL', color: TEXT.amber, fill: TOKENS.hiveAmber };
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Personal reveal unlock for the current user (falls back to global window start). */
export function personalRevealAt(today: { userRevealAt?: number; question: { revealAt: number } }): number {
  return today.userRevealAt ?? today.question.revealAt;
}
