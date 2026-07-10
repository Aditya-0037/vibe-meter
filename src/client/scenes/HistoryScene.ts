import Phaser from 'phaser';
import { gameState, getHistory, setActiveQuestion } from '../api';
import type { HistoryQuestion } from '../../shared/types';
import { FONT, GAME_HEIGHT, GAME_WIDTH, LAYOUT, TEXT, TYPE } from '../config';
import { beginScene } from '../sceneHelpers';
import {
  createButton,
  createCard,
  fadeTransition,
  label,
  showError,
  topBar,
} from './UIComponents';

export class HistoryScene extends Phaser.Scene {
  private listContainer!: Phaser.GameObjects.Container;

  constructor() {
    super('HistoryScene');
  }

  create() {
    beginScene(this);
    topBar(this, gameState.today?.stats.streak ?? 0);
    label(this, LAYOUT.padX, LAYOUT.contentTop, 'Previous rounds');

    this.listContainer = this.add.container(0, 0);
    createButton(this, GAME_WIDTH / 2, GAME_HEIGHT - 48, '← Lobby', 120, () => fadeTransition(this, 'LobbyScene'), true, 'ghost');
    void this.loadHistory();
  }

  private async loadHistory() {
    this.listContainer.removeAll(true);
    try {
      const { questions } = await getHistory();
      if (questions.length === 0) {
        this.listContainer.add(this.add.text(GAME_WIDTH / 2, 280, 'No history yet.', {
          fontFamily: FONT.body, fontSize: TYPE.body, color: TEXT.mid,
        }).setOrigin(0.5));
        return;
      }
      questions.slice(0, 8).forEach((q, i) => this.renderRow(q, 120 + i * 68));
    } catch {
      showError(this, 'Could not load history');
    }
  }

  private renderRow(q: HistoryQuestion, y: number) {
    const card = createCard(this, GAME_WIDTH / 2, y, GAME_WIDTH - LAYOUT.padX * 2, 58, q.id === gameState.today?.question.id);
    this.listContainer.add(card);

    const short = q.text.length > 48 ? `${q.text.slice(0, 48)}…` : q.text;
    this.listContainer.add(this.add.text(LAYOUT.padX + 12, y - 12, short, {
      fontFamily: FONT.body, fontSize: TYPE.caption, color: TEXT.high, wordWrap: { width: 300 },
    }).setOrigin(0, 0.5));

    let meta: string;
    if (q.hasSubmitted && q.isArchived && q.userProximity != null) {
      meta = `You matched ${q.userProximity}% · ${q.totalVoters} voted`;
    } else if (q.hasSubmitted) {
      meta = `Submitted · reveal after hour ends`;
    } else if (q.isArchived) {
      meta = `${q.totalVoters} voted · instant result`;
    } else {
      meta = `LIVE · ${q.totalVoters} voted`;
    }
    if (q.promotedByUsername) meta += ` · suggested by u/${q.promotedByUsername}`;

    this.listContainer.add(this.add.text(LAYOUT.padX + 12, y + 12, meta, {
      fontFamily: FONT.mono, fontSize: TYPE.micro, color: TEXT.mid,
    }).setOrigin(0, 0.5));

    if (!q.hasSubmitted) {
      const btn = createButton(this, GAME_WIDTH - LAYOUT.padX - 60, y, 'Play', 80, () => {
        setActiveQuestion(q.id, q.isArchived);
        fadeTransition(this, 'DialScene', { questionId: q.id, archive: q.isArchived, questionText: q.text });
      }, true, q.isArchived ? 'primary' : 'secondary');
      this.listContainer.add(btn);
    } else if (q.isArchived && q.userProximity != null) {
      this.listContainer.add(this.add.text(GAME_WIDTH - LAYOUT.padX - 12, y, `${q.userProximity}%`, {
        fontFamily: FONT.mono, fontSize: TYPE.caption, color: TEXT.amber,
      }).setOrigin(1, 0.5));
    }
  }
}
