import Phaser from 'phaser';
import { gameState, getNextQuestionStatus } from '../api';
import type { NextQuestionCandidate } from '../../shared/types';
import { FONT, GAME_HEIGHT, GAME_WIDTH, LAYOUT, TEXT, TOKENS, TYPE } from '../config';
import { beginScene } from '../sceneHelpers';
import {
  createButton,
  createCard,
  fadeTransition,
  label,
  showError,
  topBar,
} from './UIComponents';

/**
 * Real Reddit comments are the actual "vote for next question" mechanism now — this
 * screen is read-only. Users comment "Q: ..." on the game post and upvote the ones
 * they want; once a comment crosses the threshold it jumps the queue immediately.
 */
export class VoteScene extends Phaser.Scene {
  private listContainer!: Phaser.GameObjects.Container;

  constructor() {
    super('VoteScene');
  }

  create() {
    beginScene(this);
    topBar(this, gameState.today?.stats.streak ?? 0);
    label(this, LAYOUT.padX, LAYOUT.contentTop, 'Next question');

    this.add.text(
      GAME_WIDTH / 2,
      100,
      'Comment "Q: your question" on the game post on Reddit. Get enough upvotes and it jumps the queue instantly.',
      { fontFamily: FONT.body, fontSize: TYPE.caption, color: TEXT.mid, align: 'center', wordWrap: { width: 360 } }
    ).setOrigin(0.5);

    this.listContainer = this.add.container(0, 0);
    createButton(this, GAME_WIDTH / 2, GAME_HEIGHT - 100, 'Refresh', GAME_WIDTH - LAYOUT.padX * 2, () =>
      this.loadStatus(), true, 'secondary');
    createButton(this, GAME_WIDTH / 2, GAME_HEIGHT - 48, '← Lobby', 120, () => fadeTransition(this, 'LobbyScene'), true, 'ghost');

    void this.loadStatus();
  }

  private async loadStatus() {
    this.listContainer.removeAll(true);
    try {
      const status = await getNextQuestionStatus();
      let y = 160;

      if (status.currentPromotedBy) {
        this.listContainer.add(this.add.text(GAME_WIDTH / 2, y, `Current question suggested by u/${status.currentPromotedBy}`, {
          fontFamily: FONT.body, fontSize: TYPE.micro, color: TEXT.low, align: 'center', wordWrap: { width: 360 },
        }).setOrigin(0.5));
        y += 32;
      }

      if (!status.postAvailable) {
        this.listContainer.add(this.add.text(GAME_WIDTH / 2, y + 40, 'Comment monitoring isn\'t set up yet for this post.', {
          fontFamily: FONT.body, fontSize: TYPE.body, color: TEXT.mid, align: 'center', wordWrap: { width: 320 },
        }).setOrigin(0.5));
        return;
      }

      if (status.candidates.length === 0) {
        this.listContainer.add(this.add.text(GAME_WIDTH / 2, y + 40, 'No "Q:" comments yet. Be the first to suggest one on Reddit.', {
          fontFamily: FONT.display, fontSize: TYPE.body, color: TEXT.mid, align: 'center', wordWrap: { width: 320 },
        }).setOrigin(0.5));
        return;
      }

      status.candidates.slice(0, 6).forEach((cand, i) => this.renderCandidate(cand, status.threshold, y + 60 + i * 76));
    } catch {
      showError(this, 'Could not load next-question status');
    }
  }

  private renderCandidate(cand: NextQuestionCandidate, threshold: number, y: number) {
    const card = createCard(this, GAME_WIDTH / 2, y, GAME_WIDTH - LAYOUT.padX * 2, 68);
    this.listContainer.add(card);

    const short = cand.text.length > 64 ? `${cand.text.slice(0, 64)}…` : cand.text;
    this.listContainer.add(this.add.text(LAYOUT.padX + 12, y - 16, short, {
      fontFamily: FONT.body, fontSize: TYPE.caption, color: TEXT.high, wordWrap: { width: 300 },
    }).setOrigin(0, 0));

    this.listContainer.add(this.add.text(LAYOUT.padX + 12, y + 14, `u/${cand.author}`, {
      fontFamily: FONT.mono, fontSize: TYPE.micro, color: TEXT.mid,
    }).setOrigin(0, 0));

    const close = cand.score >= threshold * 0.7;
    const scoreColor = cand.score >= threshold ? TEXT.green : close ? TEXT.amber : TEXT.mid;
    this.listContainer.add(this.add.text(GAME_WIDTH - LAYOUT.padX - 12, y, `${cand.score}/${threshold} ▲`, {
      fontFamily: FONT.mono, fontSize: TYPE.caption, color: scoreColor, fontStyle: '600',
    }).setOrigin(1, 0.5));

    const barW = GAME_WIDTH - LAYOUT.padX * 2 - 24;
    const pct = Phaser.Math.Clamp(cand.score / threshold, 0, 1);
    const bar = this.add.graphics();
    bar.fillStyle(TOKENS.hairline, 1);
    bar.fillRoundedRect(LAYOUT.padX + 12, y + 24, barW, 4, 2);
    bar.fillStyle(pct >= 1 ? TOKENS.consensusGreen : TOKENS.hiveAmber, 1);
    bar.fillRoundedRect(LAYOUT.padX + 12, y + 24, barW * pct, 4, 2);
    this.listContainer.add(bar);
  }
}
