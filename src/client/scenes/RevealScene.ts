import Phaser from 'phaser';
import { gameState, getReveal } from '../api';
import { FONT, GAME_HEIGHT, GAME_WIDTH, LAYOUT, TEXT, TYPE, gapVerdict, prefersReducedMotion } from '../config';
import { DialGauge } from '../components/DialGauge';
import type { RevealData } from '../../shared/types';
import { beginScene } from '../sceneHelpers';
import {
  createButton,
  countUpText,
  createCard,
  createLoader,
  fadeTransition,
  formatCountdown,
  label,
  showError,
} from './UIComponents';

export class RevealScene extends Phaser.Scene {
  constructor() {
    super('RevealScene');
  }

  private reveal!: RevealData;
  private dial!: DialGauge;
  private overlay!: Phaser.GameObjects.Rectangle;
  private skipBtn?: Phaser.GameObjects.Container;
  private skipped = false;

  async create() {
    beginScene(this);
    const loader = createLoader(this, GAME_WIDTH / 2, 360);
    const loadText = this.add.text(GAME_WIDTH / 2, 392, 'Loading distribution', { fontFamily: FONT.mono, fontSize: TYPE.caption, color: TEXT.mid }).setOrigin(0.5);

    try {
      const data = await getReveal(gameState.activeQuestionId ?? undefined);
      if ('locked' in data && data.locked) {
        loader.destroy();
        const remaining = data.revealAt - Date.now();
        loadText.setText(
          remaining > 0
            ? `Reveal in ${formatCountdown(remaining)}\n${data.vibePulse}`
            : `Reveal opens soon.\n${data.vibePulse}`
        );
        this.time.delayedCall(2500, () => fadeTransition(this, 'LobbyScene'));
        return;
      }
      this.reveal = data;
      gameState.reveal = data;
      loader.destroy();
      loadText.destroy();
      await this.runSequence();
    } catch {
      loader.destroy();
      loadText.destroy();
      showError(this, 'Could not load reveal.');
    }
  }

  private async runSequence() {
    label(this, LAYOUT.padX, 72, this.reveal.isReplay ? 'Replay reveal' : 'Community reveal');
    if (this.reveal.isReplay) {
      this.add.text(GAME_WIDTH / 2, 96, 'Archived round · no streak or leaderboard credit', {
        fontFamily: FONT.body, fontSize: TYPE.micro, color: TEXT.mid,
      }).setOrigin(0.5);
    }
    this.dial = new DialGauge(this, GAME_WIDTH / 2, 280, 120, 'readonly');
    const userVal = this.reveal.userValue ?? 50;
    this.dial.setValue(userVal);

    this.overlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0);

    // Skip affordance after 1.5s
    this.time.delayedCall(1500, () => {
      if (this.skipped) return;
      this.skipBtn = createButton(this, GAME_WIDTH - LAYOUT.padX - 40, 40, 'Skip ▸', 72, () => {
        this.skipped = true;
        this.skipBtn?.destroy();
        fadeTransition(this, 'ScoreScene');
      }, true, 'ghost');
    });

    if (this.skipped) return;

    // Step 1 — Anticipation (400ms dim + jitter)
    await this.tweenPromise({ targets: this.overlay, alpha: 0.3, duration: prefersReducedMotion() ? 100 : 400 });
    this.dial.startJitter();
    await this.delay(prefersReducedMotion() ? 100 : 400);

    if (this.skipped) return;

    // Step 2 — Crowd needle sweep (600ms)
    this.dial.stopJitter();
    await this.dial.sweepCrowdNeedle(this.reveal.median, prefersReducedMotion() ? 200 : 600);

    if (this.skipped) return;

    // Step 3 — Gap fill + verdict stamp (300ms delay + 400ms)
    await this.delay(prefersReducedMotion() ? 50 : 300);
    const gap = Math.abs(userVal - this.reveal.median);
    const verdict = gapVerdict(gap);
    this.dial.fillGap(verdict.fill);

    const stamp = this.add.text(GAME_WIDTH / 2, 420, verdict.label, {
      fontFamily: FONT.body,
      fontSize: TYPE.section,
      color: verdict.color,
      fontStyle: '700',
    }).setOrigin(0.5).setScale(1.15).setAlpha(0);

    await this.tweenPromise({ targets: stamp, scale: 1, alpha: 1, duration: prefersReducedMotion() ? 100 : 400, ease: 'Back.easeOut' });

    if (gap > 0 && gap <= 25) {
      const near = this.add.text(GAME_WIDTH / 2, 448, `You were ${Math.round(gap)} points from the hive`, {
        fontFamily: FONT.body,
        fontSize: TYPE.caption,
        color: TEXT.mid,
      }).setOrigin(0.5);
      this.time.delayedCall(3000, () => near.destroy());
    }

    if (this.skipped) return;

    // Step 4 — Score count-up (500ms)
    await this.delay(150);
    const scoreCard = createCard(this, GAME_WIDTH / 2, 520, GAME_WIDTH - LAYOUT.padX * 2, 120);
    const scoreText = this.add.text(0, -8, '0', {
      fontFamily: FONT.mono,
      fontSize: TYPE.score,
      color: TEXT.amber,
      fontStyle: '500',
    }).setOrigin(0.5);
    scoreCard.add(scoreText);

    await new Promise<void>((resolve) => {
      countUpText(this, scoreText, 0, this.reveal.pointsEarned, '', prefersReducedMotion() ? 200 : 500);
      this.time.delayedCall(prefersReducedMotion() ? 220 : 520, () => resolve());
    });

    this.add.text(GAME_WIDTH / 2, 548, `${this.reveal.userProximity}% proximity · ${this.reveal.betMultiplier}× bet`, {
      fontFamily: FONT.body,
      fontSize: TYPE.caption,
      color: TEXT.mid,
    }).setOrigin(0.5);

    if (this.skipped) return;

    // Extra beat — call out the gap between the live provisional estimate and the
    // locked-in final number, when the user watched a live estimate pre-reveal.
    if (this.reveal.liveProvisionalValue != null && this.reveal.provisionalDelta != null) {
      await this.delay(150);
      const delta = this.reveal.provisionalDelta;
      const deltaStr = delta === 0 ? '±0' : delta > 0 ? `+${delta}` : `${delta}`;
      const deltaLine = this.add.text(
        GAME_WIDTH / 2,
        568,
        `Live estimate was ${this.reveal.liveProvisionalValue}% — final is ${this.reveal.userProximity}% (Δ ${deltaStr})`,
        { fontFamily: FONT.body, fontSize: TYPE.micro, color: TEXT.amber, align: 'center', wordWrap: { width: 360 } }
      ).setOrigin(0.5).setAlpha(0);
      await this.tweenPromise({ targets: deltaLine, alpha: 1, duration: 300 });
    }

    // Step 5 — Social proof line
    await this.delay(150);
    const voters = this.reveal.totalVoters;
    const closer = this.reveal.closerThanCount ?? (voters > 0 ? Math.max(0, Math.floor(voters * (this.reveal.userProximity / 100))) : 0);
    const socialY = this.reveal.liveProvisionalValue != null ? 600 : 580;
    const social = this.add.text(
      GAME_WIDTH / 2,
      socialY,
      voters > 0
        ? `${voters.toLocaleString()} minds spoke. You were closer than ${closer.toLocaleString()} of them.`
        : 'Be among the first to shape tomorrow\'s distribution.',
      { fontFamily: FONT.body, fontSize: TYPE.caption, color: TEXT.mid, align: 'center', wordWrap: { width: 360 } }
    ).setOrigin(0.5).setAlpha(0);

    await this.tweenPromise({ targets: social, alpha: 1, duration: 300 });

    createButton(this, GAME_WIDTH / 2, 640, 'View summary', 220, () => fadeTransition(this, 'ScoreScene'), true, 'primary');
    this.skipBtn?.destroy();
  }

  private delay(ms: number) {
    return new Promise<void>((r) => this.time.delayedCall(ms, () => r()));
  }

  private tweenPromise(config: Phaser.Types.Tweens.TweenBuilderConfig) {
    return new Promise<void>((resolve) => {
      this.tweens.add({ ...config, onComplete: () => resolve() });
    });
  }
}
