import Phaser from 'phaser';
import { ensureToday, gameState, submitAnswer } from '../api';
import { FONT, GAME_HEIGHT, GAME_WIDTH, LAYOUT, TEXT, TYPE } from '../config';
import { DialGauge } from '../components/DialGauge';
import type { BetMultiplier } from '../../shared/types';
import { beginScene, requireToday, todayStreak } from '../sceneHelpers';
import {
  createBetCard,
  createButton,
  fadeTransition,
  label,
  selectBetCard,
  showError,
  staggerEnter,
  topBar,
} from './UIComponents';

export class BetScene extends Phaser.Scene {
  constructor() {
    super('BetScene');
  }

  private value = 50;
  private selected: BetMultiplier | null = null;
  private submitting = false;
  private cards: Phaser.GameObjects.Container[] = [];
  private dial!: DialGauge;

  init(data: { value: number }) {
    this.value = data.value ?? 50;
    this.selected = null;
    this.submitting = false;
    this.cards = [];
  }

  create() {
    beginScene(this);
    void this.initScene();
  }

  private async initScene() {
    if (!(await requireToday(this))) return;

    topBar(this, todayStreak());
    label(this, LAYOUT.padX, LAYOUT.contentTop, 'Confidence multiplier');

    this.dial = new DialGauge(this, GAME_WIDTH / 2, 200, 72, 'readonly');
    this.dial.setValue(this.value);

    this.add.text(GAME_WIDTH / 2, 268, 'Higher multiplier = higher stakes on the arc', {
      fontFamily: FONT.body,
      fontSize: TYPE.caption,
      color: TEXT.mid,
    }).setOrigin(0.5);

    const bets: Array<{ mult: BetMultiplier; title: string; sub: string; y: number; badge?: string }> = [
      { mult: 1, title: 'Conservative', sub: '1× points', y: 320 },
      { mult: 2, title: 'Balanced', sub: '2× points · popular', y: 410, badge: 'Popular' },
      { mult: 3, title: 'Aggressive', sub: '3× points · high variance', y: 500 },
    ];

    bets.forEach((b, i) => {
      const card = createBetCard(this, GAME_WIDTH / 2, b.y, b.mult, b.title, b.sub, b.badge);
      card.on('pointerup', () => this.selectBet(b.mult, card));
      this.cards.push(card);
      staggerEnter(this, [card], 80 + i * 50);
    });

    createButton(this, GAME_WIDTH / 2, 580, 'Lock in submission', GAME_WIDTH - LAYOUT.padX * 2, () => this.handleSubmit(), false).setName('submitBtn');

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 32, 'Submission is final once confirmed.', {
      fontFamily: FONT.body,
      fontSize: TYPE.micro,
      color: TEXT.low,
    }).setOrigin(0.5);
  }

  private selectBet(mult: BetMultiplier, card: Phaser.GameObjects.Container) {
    this.selected = mult;
    selectBetCard(card, this.cards);
    this.dial.setBetIntensity(mult);
    this.children.getByName('submitBtn')?.destroy();
    createButton(this, GAME_WIDTH / 2, 580, 'Lock in submission', GAME_WIDTH - LAYOUT.padX * 2, () => this.handleSubmit(), true).setName('submitBtn');
  }

  private async handleSubmit() {
    if (!this.selected || this.submitting) return;
    this.submitting = true;
    const qid = gameState.activeQuestionId ?? gameState.today?.question.id;
    try {
      const result = await submitAnswer({
        value: this.value,
        betMultiplier: this.selected,
        ...(qid ? { questionId: qid } : {}),
      });
      await ensureToday(true);
      if (result.instantReveal || gameState.isArchiveMode) {
        fadeTransition(this, 'RevealScene');
      } else {
        fadeTransition(this, 'WaitingScene', { value: this.value, bet: this.selected });
      }
    } catch (e) {
      this.submitting = false;
      showError(this, e instanceof Error ? e.message : 'Submission failed');
    }
  }
}
