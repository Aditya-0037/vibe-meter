import Phaser from 'phaser';
import {
  FONT,
  GAME_HEIGHT,
  GAME_WIDTH,
  LAYOUT,
  RADIUS,
  TEXT,
  TOKENS,
  TYPE,
  mindsSpoken,
  streakLabel,
} from '../config';

export { mindsSpoken, streakLabel };

/**
 * Two low-opacity glow circles behind everything (depth -10). Radii/centers are
 * chosen so the circles stay fully inside the 480x720 canvas — the previous
 * values (r=120 @ (384,80) and r=100 @ (80,432)) bled past the top and left
 * edges, which read as a stray/awkward smudge rather than a contained glow.
 */
export function drawSceneBackground(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics().setDepth(-10);
  g.fillStyle(TOKENS.ink950, 1);
  g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  g.fillStyle(TOKENS.signalViolet, 0.04);
  g.fillCircle(GAME_WIDTH * 0.8, 80, 70);
  g.fillStyle(TOKENS.hiveAmber, 0.02);
  g.fillCircle(80, GAME_HEIGHT * 0.6, 70);
  return g;
}

/** Meter bars logo — matches product name */
export function drawMeterLogo(g: Phaser.GameObjects.Graphics, cx: number, cy: number, scale: number, color: number, alpha = 1) {
  const heights = [0.4, 0.7, 1, 0.55, 0.8];
  const barW = 3 * scale;
  const gap = 2 * scale;
  let x = cx - (heights.length * barW + (heights.length - 1) * gap) / 2;
  g.fillStyle(color, alpha);
  heights.forEach((h) => {
    const barH = 12 * scale * h;
    g.fillRoundedRect(x, cy - barH / 2, barW, barH, barW / 2);
    x += barW + gap;
  });
}

export function label(scene: Phaser.Scene, x: number, y: number, text: string): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, text.toUpperCase(), {
      fontFamily: FONT.body,
      fontSize: TYPE.section,
      color: TEXT.mid,
      fontStyle: '600',
    })
    .setOrigin(0, 0);
}

export function createCard(scene: Phaser.Scene, x: number, y: number, w: number, h: number, active = false): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  const r = RADIUS.card;
  // Two-pass shadow (wider+fainter, then tighter+darker) fakes a soft drop
  // shadow without a real blur filter, so the card's edge reads as lifted off
  // the near-black page background instead of blending into it.
  const shadow = scene.add.graphics();
  shadow.fillStyle(0x000000, 0.35);
  shadow.fillRoundedRect(-w / 2 - 1, -h / 2 + 8, w + 2, h + 2, r + 2);
  shadow.fillStyle(0x000000, 0.55);
  shadow.fillRoundedRect(-w / 2 + 1, -h / 2 + 4, w, h, r);

  const bg = scene.add.graphics();
  bg.fillStyle(active ? TOKENS.ink750 : TOKENS.ink850, 1);
  bg.lineStyle(1.5, TOKENS.hairline, 1);
  bg.fillRoundedRect(-w / 2, -h / 2, w, h, r);
  bg.strokeRoundedRect(-w / 2, -h / 2, w, h, r);

  const inset = scene.add.graphics();
  inset.lineStyle(1, 0xffffff, 0.02);
  inset.strokeRoundedRect(-w / 2 + 1, -h / 2 + 1, w - 2, h * 0.35, { tl: r, tr: r, bl: 0, br: 0 });

  if (active) {
    const ring = scene.add.graphics();
    ring.lineStyle(1, TOKENS.hiveAmber, 0.6);
    ring.strokeRoundedRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, r - 2);
    c.add(ring);
  }

  c.add([shadow, bg, inset]);
  return c;
}

export function createPill(scene: Phaser.Scene, x: number, y: number, text: string, violet = true): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  const tint = violet ? TOKENS.signalViolet : TOKENS.hiveAmber;
  const t = scene.add.text(0, 0, text, { fontFamily: FONT.body, fontSize: TYPE.micro, color: TEXT.high, fontStyle: '600' });
  const w = t.width + 24;
  const h = t.height + 10;
  const bg = scene.add.graphics();
  bg.fillStyle(tint, 0.15);
  bg.lineStyle(1, tint, 0.35);
  bg.fillRoundedRect(-w / 2, -h / 2, w, h, 99);
  bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 99);
  t.setOrigin(0.5);
  c.add([bg, t]);
  return c;
}

type BtnVariant = 'primary' | 'secondary' | 'ghost';

export function createButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  labelText: string,
  width: number,
  onClick: () => void,
  enabled = true,
  variant: BtnVariant = 'primary'
): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  const h = 50;
  const bg = scene.add.graphics();
  const text = scene.add.text(0, 0, labelText, {
    fontFamily: FONT.body,
    fontSize: TYPE.body,
    fontStyle: '600',
  }).setOrigin(0.5);

  const draw = (hover = false) => {
    bg.clear();
    if (!enabled) {
      bg.fillStyle(TOKENS.ink850, 1);
      bg.lineStyle(1, TOKENS.hairline, 0.5);
      bg.fillRoundedRect(-width / 2, -h / 2, width, h, RADIUS.btn);
      bg.strokeRoundedRect(-width / 2, -h / 2, width, h, RADIUS.btn);
      text.setColor(TEXT.low);
      return;
    }
    if (variant === 'primary') {
      const top = hover ? TOKENS.hiveAmberLight : TOKENS.hiveAmber;
      bg.fillStyle(top, 1);
      bg.fillRoundedRect(-width / 2, -h / 2, width, h, RADIUS.btn);
      bg.fillStyle(0x000000, 0.15);
      bg.fillRoundedRect(-width / 2, h / 2 - 4, width, 4, { tl: 0, tr: 0, bl: RADIUS.btn, br: RADIUS.btn });
      text.setColor(TEXT.ink);
    } else if (variant === 'secondary') {
      bg.fillStyle(0x000000, 0);
      bg.lineStyle(1, hover ? 0x9691b0 : TOKENS.hairline, 1);
      bg.strokeRoundedRect(-width / 2, -h / 2, width, h, RADIUS.btn);
      text.setColor(TEXT.high);
    } else {
      text.setColor(hover ? TEXT.amber : TEXT.mid);
    }
  };

  draw();
  c.add([bg, text]);
  c.setSize(width, h);
  if (enabled) {
    c.setInteractive({ useHandCursor: true });
    c.on('pointerover', () => draw(true));
    c.on('pointerout', () => { draw(); scene.tweens.add({ targets: c, scale: 1, duration: 100 }); });
    c.on('pointerdown', () => scene.tweens.add({ targets: c, scale: 0.98, duration: 80 }));
    c.on('pointerup', () => { draw(true); scene.tweens.add({ targets: c, scale: 1, duration: 100 }); onClick(); });
  }
  return c;
}

/** Streak flame with tiered visual states */
export function createStreakFlame(scene: Phaser.Scene, x: number, y: number, streak: number): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  if (streak <= 0) {
    const dot = scene.add.circle(0, 0, 3, TOKENS.hiveAmber, 0.4);
    c.add(dot);
    return c;
  }
  if (streak <= 2) {
    c.add(scene.add.circle(0, 0, 4, TOKENS.hiveAmber, 0.8));
    return c;
  }
  const g = scene.add.graphics();
  g.fillStyle(TOKENS.hiveAmber, 1);
  g.fillTriangle(-5, 4, 5, 4, 0, -8);
  g.fillStyle(TOKENS.hiveAmberLight, 0.8);
  g.fillTriangle(-3, 2, 3, 2, 0, -5);
  c.add(g);
  if (streak >= 7) {
    scene.tweens.add({ targets: g, alpha: { from: 0.7, to: 1 }, duration: 800, yoyo: true, repeat: -1 });
  }
  if (streak >= 14) {
    for (let i = 0; i < 3; i++) {
      const ember = scene.add.circle(-2 + i * 2, -10, 1.5, TOKENS.hiveAmberLight, 0.6);
      c.add(ember);
      scene.tweens.add({ targets: ember, y: -20, alpha: 0, duration: 1200 + i * 200, repeat: -1, delay: i * 400 });
    }
  }
  return c;
}

export function topBar(scene: Phaser.Scene, streak: number): Phaser.GameObjects.Container {
  const bar = scene.add.container(0, 0);
  const bg = scene.add.graphics();
  bg.fillStyle(TOKENS.ink950, 0.95);
  bg.fillRect(0, 0, GAME_WIDTH, LAYOUT.headerH);
  bg.lineStyle(1, TOKENS.hairline, 1);
  bg.lineBetween(0, LAYOUT.headerH, GAME_WIDTH, LAYOUT.headerH);

  const logo = scene.add.graphics();
  drawMeterLogo(logo, LAYOUT.padX + 10, LAYOUT.headerH / 2, 1, TOKENS.signalViolet);

  const title = scene.add.text(LAYOUT.padX + 28, LAYOUT.headerH / 2, 'Vibe Meter', {
    fontFamily: FONT.body,
    fontSize: '15px',
    color: TEXT.high,
    fontStyle: '700',
  }).setOrigin(0, 0.5);

  // Never truncate the title with an ellipsis — shrink to fit the space left
  // over between the logo and the streak indicator instead. Wordwrap isn't an
  // option here (single-line 56px header), so auto-shrink is the safe minimal
  // fix; at the current "Vibe Meter" copy this loop runs zero iterations.
  const titleMaxW = GAME_WIDTH - (LAYOUT.padX + 28) - LAYOUT.padX - 96;
  let titleSize = 15;
  while (title.width > titleMaxW && titleSize > 10) {
    titleSize -= 1;
    title.setFontSize(titleSize);
  }

  const streakWrap = scene.add.container(GAME_WIDTH - LAYOUT.padX, LAYOUT.headerH / 2);
  const flame = createStreakFlame(scene, -40, 0, streak);
  const st = scene.add.text(-20, 0, streak > 0 ? `${streak}d` : '0d', {
    fontFamily: FONT.mono,
    fontSize: TYPE.caption,
    color: streak > 0 ? TEXT.amber : TEXT.low,
  }).setOrigin(0, 0.5);
  streakWrap.add([flame, st]);

  bar.add([bg, logo, title, streakWrap]);
  return bar;
}

export function difficultyBadge(scene: Phaser.Scene, x: number, y: number, difficulty: string): Phaser.GameObjects.Container {
  const map: Record<string, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard · 2×' };
  return createPill(scene, x, y, map[difficulty] ?? difficulty, true);
}

export function createBetCard(
  scene: Phaser.Scene,
  x: number,
  y: number,
  mult: number,
  title: string,
  subtitle: string,
  badge?: string
): Phaser.GameObjects.Container {
  const w = GAME_WIDTH - LAYOUT.padX * 2;
  const h = 76;
  const c = scene.add.container(x, y);
  const bg = scene.add.graphics();
  const draw = (sel: boolean) => {
    bg.clear();
    bg.fillStyle(sel ? TOKENS.ink750 : TOKENS.ink850, 1);
    bg.lineStyle(1, sel ? TOKENS.hiveAmber : TOKENS.hairline, sel ? 0.8 : 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, RADIUS.sm);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, RADIUS.sm);
  };
  draw(false);

  c.add(bg);
  c.add(scene.add.text(-w / 2 + 16, -8, `${mult}×`, { fontFamily: FONT.mono, fontSize: TYPE.section, color: TEXT.amber, fontStyle: '700' }).setOrigin(0, 0.5));
  c.add(scene.add.text(-w / 2 + 16, 12, title, { fontFamily: FONT.body, fontSize: TYPE.body, color: TEXT.high, fontStyle: '600' }).setOrigin(0, 0.5));
  c.add(scene.add.text(-w / 2 + 16, 30, subtitle, { fontFamily: FONT.body, fontSize: TYPE.caption, color: TEXT.mid }).setOrigin(0, 0.5));
  if (badge) c.add(createPill(scene, w / 2 - 50, -h / 2 + 14, badge, false));

  const radio = scene.add.graphics();
  const drawRadio = (on: boolean) => {
    radio.clear();
    radio.lineStyle(2, on ? TOKENS.hiveAmber : TOKENS.hairline, 1);
    radio.strokeCircle(w / 2 - 20, 0, 9);
    if (on) { radio.fillStyle(TOKENS.hiveAmber, 1); radio.fillCircle(w / 2 - 20, 0, 4); }
  };
  drawRadio(false);
  c.add(radio);
  c.setSize(w, h);
  c.setData('draw', draw);
  c.setData('drawRadio', drawRadio);
  c.setInteractive({ useHandCursor: true });
  return c;
}

export function selectBetCard(selected: Phaser.GameObjects.Container, all: Phaser.GameObjects.Container[]) {
  all.forEach((card) => {
    const sel = card === selected;
    (card.getData('draw') as (s: boolean) => void)(sel);
    (card.getData('drawRadio') as (on: boolean) => void)(sel);
    card.setAlpha(sel ? 1 : 0.5);
  });
}

export function fadeTransition(scene: Phaser.Scene, nextScene: string, data?: object) {
  scene.cameras.main.fadeOut(280, 11, 10, 18);
  scene.cameras.main.once('camerafadeoutcomplete', () => scene.scene.start(nextScene, data));
}

export function staggerEnter(scene: Phaser.Scene, targets: Phaser.GameObjects.GameObject[], delay = 0) {
  targets.forEach((t, i) => {
    if (!('y' in t) || !('alpha' in t)) return;
    const obj = t as Phaser.GameObjects.Text;
    const endY = obj.y;
    obj.y = endY + 12;
    obj.alpha = 0;
    scene.tweens.add({ targets: obj, y: endY, alpha: 1, duration: 380, delay: delay + i * 60, ease: 'Cubic.easeOut' });
  });
}

export function showError(scene: Phaser.Scene, message: string, onRetry?: () => void) {
  const overlay = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0, 0.55);
  createCard(scene, GAME_WIDTH / 2, GAME_HEIGHT / 2, 300, onRetry ? 130 : 100);
  scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - (onRetry ? 16 : 0), message, {
    fontFamily: FONT.body,
    fontSize: TYPE.body,
    color: TEXT.high,
    align: 'center',
    wordWrap: { width: 260 },
  }).setOrigin(0.5);

  if (onRetry) {
    createButton(scene, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 36, 'Retry', 120, () => {
      overlay.destroy();
      onRetry();
    }, true, 'primary');
  } else {
    scene.time.delayedCall(3200, () => overlay.destroy());
  }
}

export function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function createLoader(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Arc {
  return scene.add.circle(x, y, 16, TOKENS.hiveAmber, 0).setStrokeStyle(2, TOKENS.hiveAmber, 0.3);
}

export function countUpText(
  scene: Phaser.Scene,
  textObj: Phaser.GameObjects.Text,
  from: number,
  to: number,
  suffix: string,
  duration = 500
) {
  const proxy = { v: from };
  scene.tweens.add({
    targets: proxy,
    v: to,
    duration,
    ease: 'Cubic.easeOut',
    onUpdate: () => textObj.setText(`${Math.round(proxy.v)}${suffix}`),
    onComplete: () => scene.tweens.add({ targets: textObj, y: textObj.y - 4, duration: 80, yoyo: true }),
  });
}

export const enterAnim = staggerEnter;
export const createGlassCard = createCard;
export const createPanel = createCard;
export function drawVibeNodes(g: Phaser.GameObjects.Graphics, cx: number, cy: number, _r: number, color: number, a = 1) {
  drawMeterLogo(g, cx, cy, 1, color, a);
}
