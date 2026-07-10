import Phaser from 'phaser';
import { ensureToday, gameState, getPulse, submitUgc } from '../api';
import { FONT, GAME_HEIGHT, GAME_WIDTH, LAYOUT, TEXT, TYPE, personalRevealAt } from '../config';
import { DialGauge } from '../components/DialGauge';
import { beginScene, requireToday, todayStreak } from '../sceneHelpers';
import {
  createButton,
  createCard,
  fadeTransition,
  formatCountdown,
  label,
  topBar,
} from './UIComponents';

export class WaitingScene extends Phaser.Scene {
  constructor() {
    super('WaitingScene');
  }

  private value = 50;
  private bet = 1;
  private dial!: DialGauge;
  private pollTimer?: Phaser.Time.TimerEvent;
  private countdownTimer?: Phaser.Time.TimerEvent;
  private countdownText?: Phaser.GameObjects.Text;

  init(data: { value: number; bet: number }) {
    this.value = data.value ?? 50;
    this.bet = data.bet ?? 1;
  }

  create() {
    beginScene(this);
    void this.initScene();
  }

  private async initScene() {
    if (!(await requireToday(this))) return;

    topBar(this, todayStreak());
    label(this, LAYOUT.padX, LAYOUT.contentTop, 'Submission received');

    createCard(this, GAME_WIDTH / 2, 200, GAME_WIDTH - LAYOUT.padX * 2, 200);
    this.dial = new DialGauge(this, GAME_WIDTH / 2, 180, 100, 'readonly');
    this.dial.setValue(this.value);
    this.dial.setBetIntensity(this.bet);
    this.dial.setMode('locked');

    this.add.text(GAME_WIDTH / 2, 280, `${this.value} · ${this.bet}× locked`, {
      fontFamily: FONT.mono,
      fontSize: TYPE.body,
      color: TEXT.amber,
    }).setOrigin(0.5);

    const pulseLabel = this.add.text(GAME_WIDTH / 2, 320, 'Reading community signal…', {
      fontFamily: FONT.body,
      fontSize: TYPE.body,
      color: TEXT.mid,
      align: 'center',
      wordWrap: { width: 340 },
    }).setOrigin(0.5);

    try {
      const pulse = await getPulse();
      pulseLabel.setText(pulse.pulse);
    } catch { /* default */ }

    this.countdownText = this.add.text(GAME_WIDTH / 2, 380, '', {
      fontFamily: FONT.mono,
      fontSize: TYPE.section,
      color: TEXT.amber,
      fontStyle: '500',
    }).setOrigin(0.5);

    createButton(this, GAME_WIDTH / 2, 460, 'Suggest a question', GAME_WIDTH - LAYOUT.padX * 2, () => this.showUgc(), true, 'secondary');
    createButton(this, GAME_WIDTH / 2, 620, '← Lobby', 120, () => fadeTransition(this, 'LobbyScene'), true, 'ghost');
    this.updateCountdown();
    this.pollTimer = this.time.addEvent({
      delay: 30000,
      loop: true,
      callback: async () => {
        try {
          await ensureToday(true);
          this.updateCountdown();
        } catch { /* ignore */ }
      },
    });
    this.countdownTimer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.updateCountdown() });
  }

  private updateCountdown() {
    const today = gameState.today;
    if (!today) return;
    const remaining = personalRevealAt(today) - Date.now();
    if (remaining <= 0) {
      this.countdownText?.setText('Reveal is live');
      if (!this.children.getByName('revealBtn')) {
        createButton(this, GAME_WIDTH / 2, 520, 'Open reveal', GAME_WIDTH - LAYOUT.padX * 2, () => fadeTransition(this, 'RevealScene'), true, 'primary').setName('revealBtn');
      }
      return;
    }
    this.countdownText?.setText(`Reveal in ${formatCountdown(remaining)}`);
  }

  private showUgc() {
    const overlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0, 0.65);
    createCard(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20, 340, 200);
    const input = document.createElement('input');
    input.placeholder = '10–120 characters';
    input.style.cssText = 'position:fixed;left:50%;top:46%;transform:translate(-50%,-50%);width:min(280px,86vw);padding:14px;border-radius:10px;border:1px solid #2A2740;background:#141220;color:#EDEAF6;font:500 14px Inter,sans-serif;z-index:9999';
    document.body.appendChild(input);
    input.focus();
    const close = () => { input.remove(); overlay.destroy(); };
    createButton(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 40, 'Submit', 180, async () => {
      if (input.value.trim().length < 10) return;
      try { await submitUgc({ questionText: input.value.trim(), difficulty: 'medium', theme: 'general' }); close(); } catch { /* */ }
    }, true, 'primary');
    createButton(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 100, 'Cancel', 100, close, true, 'ghost');
  }

  shutdown() {
    this.pollTimer?.destroy();
    this.countdownTimer?.destroy();
  }
}
