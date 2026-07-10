import Phaser from 'phaser';
import { clearActiveQuestion, ensureToday, gameState, getLiveProvisional, getLiveStats, getPulse } from '../api';
import { FONT, GAME_WIDTH, LAYOUT, TEXT, TYPE, mindsSpoken, personalRevealAt } from '../config';
import { DialGauge } from '../components/DialGauge';
import { beginScene } from '../sceneHelpers';
import {
  createButton,
  createCard,
  createPill,
  difficultyBadge,
  fadeTransition,
  formatCountdown,
  label,
  showError,
  staggerEnter,
  topBar,
} from './UIComponents';

export class LobbyScene extends Phaser.Scene {
  private pollTimer?: Phaser.Time.TimerEvent;
  private countdownTimer?: Phaser.Time.TimerEvent;
  private countdownText?: Phaser.GameObjects.Text;
  private voterText?: Phaser.GameObjects.Text;
  private waitDial?: DialGauge;
  private liveMatchText?: Phaser.GameObjects.Text;

  constructor() {
    super('LobbyScene');
  }

  create() {
    beginScene(this);
    void this.loadAndBuild();
  }

  private async loadAndBuild() {
    const loader = this.add.text(GAME_WIDTH / 2, 360, 'Loading…', {
      fontFamily: FONT.mono,
      fontSize: TYPE.caption,
      color: TEXT.mid,
    }).setOrigin(0.5);

    try {
      await ensureToday();
      loader.destroy();
      this.buildUI();
    } catch {
      loader.destroy();
      showError(this, 'Could not load today\'s question.', () => this.scene.restart());
    }
  }

  private buildUI() {
    const data = gameState.today;
    if (!data) return;

    const q = data.question;
    topBar(this, data.stats.streak);
    label(this, LAYOUT.padX, LAYOUT.contentTop, 'Live question');
    // Both badges live in this header row, well above the card (which starts
    // at y=130) — that keeps them structurally decoupled from the wrapped
    // question title's vertical extent, so they can never collide with it no
    // matter how many lines the title wraps to (was previously placed inside
    // the card at a fixed y=140, which the longest seed/UGC questions'
    // 4-line-wrapped title can reach up into). See fix #1 write-up.
    difficultyBadge(this, GAME_WIDTH - LAYOUT.padX - 136, LAYOUT.contentTop + 4, q.difficulty);
    createPill(this, GAME_WIDTH - LAYOUT.padX - 50, LAYOUT.contentTop + 4, q.theme.replace(/^[^\s]+\s/, ''));

    const card = createCard(this, GAME_WIDTH / 2, 250, GAME_WIDTH - LAYOUT.padX * 2, 240, !data.hasSubmitted);

    const qText = this.add.text(GAME_WIDTH / 2, 220, q.text, {
      fontFamily: FONT.display,
      fontSize: TYPE.question,
      color: TEXT.high,
      fontStyle: '500',
      align: 'center',
      lineSpacing: 4,
      wordWrap: { width: LAYOUT.maxTextW },
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, 320, `${q.leftLabel ?? '0'} — ${q.rightLabel ?? '100'}`, {
      fontFamily: FONT.body,
      fontSize: TYPE.caption,
      color: TEXT.mid,
    }).setOrigin(0.5);

    if (q.promotedByUsername) {
      // TEXT.mid, not TEXT.low: this line can render on the card's "active"
      // (ink750) surface when !hasSubmitted, where TEXT.low only hits ~4.2:1
      // (just under the 4.5:1 AA floor for this text size) — see config.ts.
      this.add.text(GAME_WIDTH / 2, 344, `Next question suggested by u/${q.promotedByUsername}`, {
        fontFamily: FONT.body,
        fontSize: TYPE.micro,
        color: TEXT.mid,
        fontStyle: 'italic',
      }).setOrigin(0.5);
    }

    if (!data.hasSubmitted) {
      const pulseW = GAME_WIDTH - LAYOUT.padX * 2;
      const pulseCard = createCard(this, GAME_WIDTH / 2, 400, pulseW, 52);
      pulseCard.setSize(pulseW, 52);
      pulseCard.setInteractive({ useHandCursor: true });
      const pulseLabel = this.add.text(GAME_WIDTH / 2, 392, 'Tap for community signal', {
        fontFamily: FONT.body,
        fontSize: TYPE.caption,
        color: TEXT.mid,
      }).setOrigin(0.5);
      pulseCard.on('pointerup', async () => {
        try {
          const pulse = await getPulse();
          pulseLabel.setText(pulse.pulse);
          pulseLabel.setColor(TEXT.amber);
        } catch {
          pulseLabel.setText('Signal unavailable');
        }
      });
    }

    this.voterText = this.add.text(GAME_WIDTH / 2, 455, mindsSpoken(data.totalVoters), {
      fontFamily: FONT.body,
      fontSize: TYPE.body,
      color: TEXT.mid,
    }).setOrigin(0.5);

    void getLiveStats().then((live) => {
      if (data.hasSubmitted && live.userValue != null) {
        this.voterText?.setText(`${mindsSpoken(live.totalVoters)} · You read ${live.userValue}`);
      }
    }).catch(() => { /* ignore */ });

    const revealAt = personalRevealAt(data);
    if (data.hasSubmitted && !data.revealReady && Date.now() < revealAt) {
      createPill(this, GAME_WIDTH / 2, 468, 'LIVE · PROVISIONAL', false);
      this.waitDial = new DialGauge(this, GAME_WIDTH / 2, 540, 60, 'readonly');
      if (data.submission) {
        this.waitDial.setValue(data.submission.value, true);
        this.waitDial.setMode('locked');
      }
      this.liveMatchText = this.add.text(GAME_WIDTH / 2, 600, 'Reading the room…', {
        fontFamily: FONT.mono,
        fontSize: TYPE.body,
        color: TEXT.mid,
      }).setOrigin(0.5);
      this.countdownText = this.add.text(GAME_WIDTH / 2, 626, '', {
        fontFamily: FONT.mono,
        fontSize: TYPE.section,
        color: TEXT.amber,
      }).setOrigin(0.5);
      this.updateCountdown();
      void this.refreshLiveProvisional();
    }

    this.updateCta(data);
    this.pollTimer = this.time.addEvent({ delay: 30000, loop: true, callback: () => this.refresh() });
    this.countdownTimer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.updateCountdown() });
    staggerEnter(this, [card, qText], 60);
  }

  private updateCta(data: typeof gameState.today) {
    if (!data) return;
    this.children.getByName('cta')?.destroy();
    this.children.getByName('cta2')?.destroy();
    this.children.getByName('cta3')?.destroy();
    this.children.getByName('cta4')?.destroy();

    // Primary CTA slot is always present (clear top-of-hierarchy action), and
    // "Reveal winners" now renders in its disabled visual state while waiting
    // instead of not existing at all — previously the row was just the three
    // secondary/ghost nav buttons with no primary action and no indication a
    // reveal was coming, which read as flat/unclear hierarchy.
    if (!data.hasSubmitted) {
      clearActiveQuestion();
      createButton(this, GAME_WIDTH / 2, 620, 'Vote on live question', GAME_WIDTH - LAYOUT.padX * 2, () =>
        fadeTransition(this, 'DialScene'), true, 'primary').setName('cta');
    } else {
      const ready = data.revealReady || Date.now() >= personalRevealAt(data);
      createButton(this, GAME_WIDTH / 2, 620, 'Reveal winners', GAME_WIDTH - LAYOUT.padX * 2, () =>
        fadeTransition(this, 'RevealScene'), ready, 'primary').setName('cta');
    }

    // Secondary nav row: three equal-width buttons with matching 12px gaps
    // (was 30px/40px — inconsistent), same secondary/secondary/ghost variant
    // hierarchy (ghost = least important/least frequent action).
    const navW = (GAME_WIDTH - LAYOUT.padX * 2 - 24) / 3;
    const navY = 680;
    const x1 = LAYOUT.padX + navW / 2;
    const x2 = x1 + navW + 12;
    const x3 = x2 + navW + 12;
    createButton(this, x1, navY, 'Vote next Q', navW, () => fadeTransition(this, 'VoteScene'), true, 'secondary').setName('cta2');
    createButton(this, x2, navY, 'History', navW, () => fadeTransition(this, 'HistoryScene'), true, 'secondary').setName('cta3');
    createButton(this, x3, navY, 'Rankings', navW, () => fadeTransition(this, 'LeaderboardScene'), true, 'ghost').setName('cta4');
  }

  private async refresh() {
    try {
      await ensureToday(true);
      this.voterText?.setText(mindsSpoken(gameState.today!.totalVoters));
      this.updateCountdown();
      this.updateCta(gameState.today);
      void this.refreshLiveProvisional();
    } catch { /* ignore */ }
  }

  /** Instantly-updating provisional match % while the question is still open — no
   * full reveal animation, just the number ticking as votes accumulate. */
  private async refreshLiveProvisional() {
    const data = gameState.today;
    if (!this.liveMatchText || !data?.hasSubmitted || data.revealReady || data.isArchived) return;
    try {
      const live = await getLiveProvisional();
      if (live.available && live.provisionalValue != null) {
        this.liveMatchText.setText(`${live.provisionalValue}% live match so far`);
      }
    } catch { /* ignore */ }
  }

  private updateCountdown() {
    const data = gameState.today;
    if (!data?.hasSubmitted || data.revealReady) return;
    const remaining = personalRevealAt(data) - Date.now();
    if (remaining <= 0) {
      this.countdownText?.setText('Reveal is live');
      this.updateCta(data);
      return;
    }
    this.countdownText?.setText(`Reveal in ${formatCountdown(remaining)}`);
  }

  shutdown() {
    this.pollTimer?.destroy();
    this.countdownTimer?.destroy();
  }
}
