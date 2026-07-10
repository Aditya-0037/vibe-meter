import Phaser from 'phaser';
import { gameState } from '../api';
import { FONT, GAME_WIDTH, LAYOUT, TEXT, TYPE } from '../config';
import { DialGauge } from '../components/DialGauge';
import { beginScene, requireToday, todayStreak } from '../sceneHelpers';
import {
  createButton,
  createCard,
  difficultyBadge,
  fadeTransition,
  label,
  staggerEnter,
  topBar,
} from './UIComponents';

export class DialScene extends Phaser.Scene {
  private dial!: DialGauge;
  private hasMoved = false;
  private lockBtn!: Phaser.GameObjects.Container;
  private selectedValue = 50;
  private questionText = '';
  private questionId: string | undefined;
  private archive = false;

  constructor() {
    super('DialScene');
  }

  init(data: { questionId?: string; archive?: boolean; questionText?: string }) {
    this.questionId = data.questionId;
    this.archive = data.archive ?? false;
    this.questionText = data.questionText ?? '';
    this.hasMoved = false;
    this.selectedValue = 50;
  }

  create() {
    beginScene(this);
    void this.initScene();
  }

  private async initScene() {
    if (!(await requireToday(this))) return;

    const q = gameState.today!.question;
    const isLive = !this.questionId || this.questionId === q.id;
    const text = isLive ? q.text : (this.questionText || q.text);
    const left = q.leftLabel ?? '0';
    const right = q.rightLabel ?? '100';

    topBar(this, todayStreak());
    label(this, LAYOUT.padX, LAYOUT.contentTop, this.archive ? 'Archive round' : 'Set your reading');

    this.add.text(GAME_WIDTH / 2, 96, text, {
      fontFamily: FONT.display,
      fontSize: TYPE.question,
      color: TEXT.high,
      fontStyle: '500',
      align: 'center',
      lineSpacing: 4,
      wordWrap: { width: LAYOUT.maxTextW },
    }).setOrigin(0.5, 0);

    if (isLive) {
      difficultyBadge(this, GAME_WIDTH - LAYOUT.padX - 36, LAYOUT.contentTop + 4, q.difficulty);
    }

    createCard(this, GAME_WIDTH / 2, 340, GAME_WIDTH - LAYOUT.padX * 2, 280);
    this.dial = new DialGauge(this, GAME_WIDTH / 2, 300, 130, 'interactive');

    const hint = this.add.text(GAME_WIDTH / 2, 480, 'Drag the needle to your answer', {
      fontFamily: FONT.body,
      fontSize: TYPE.caption,
      color: TEXT.mid,
    }).setOrigin(0.5);

    this.add.text(LAYOUT.padX + 8, 430, left, { fontFamily: FONT.body, fontSize: TYPE.micro, color: TEXT.low }).setOrigin(0, 0.5);
    this.add.text(GAME_WIDTH - LAYOUT.padX - 8, 430, right, { fontFamily: FONT.body, fontSize: TYPE.micro, color: TEXT.low }).setOrigin(1, 0.5);

    this.lockBtn = this.createLockButton(false);

    createButton(this, GAME_WIDTH / 2, 620, '← Lobby', 120, () => fadeTransition(this, 'LobbyScene'), true, 'ghost');

    let lastV = 50;
    this.events.on('update', () => {
      const v = this.dial.getValue();
      if (v !== lastV) {
        lastV = v;
        this.selectedValue = v;
        if (!this.hasMoved && v !== 50) {
          this.hasMoved = true;
          hint.destroy();
          this.lockBtn.destroy();
          this.lockBtn = this.createLockButton(true);
        }
      }
    });

    staggerEnter(this, [this.dial], 80);
  }

  private createLockButton(enabled: boolean) {
    return createButton(
      this,
      GAME_WIDTH / 2,
      560,
      'Lock reading',
      GAME_WIDTH - LAYOUT.padX * 2,
      () => this.lockReading(),
      enabled
    );
  }

  private lockReading() {
    this.selectedValue = this.dial.getValue();
    fadeTransition(this, 'BetScene', { value: this.selectedValue });
  }
}

export { DialScene as SliderScene };
