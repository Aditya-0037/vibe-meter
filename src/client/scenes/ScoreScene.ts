import Phaser from 'phaser';
import { gameState, getToday } from '../api';
import { FONT, GAME_HEIGHT, GAME_WIDTH, LAYOUT, TEXT, TYPE, streakLabel } from '../config';
import { RANK_LABELS, RANK_THRESHOLDS, nextRankThreshold } from '../../shared/types';
import { beginScene } from '../sceneHelpers';
import {
  createButton,
  createCard,
  fadeTransition,
  label,
  topBar,
} from './UIComponents';

export class ScoreScene extends Phaser.Scene {
  constructor() {
    super('ScoreScene');
  }

  async create() {
    beginScene(this);
    const reveal = gameState.reveal;
    if (!reveal) { fadeTransition(this, 'LobbyScene'); return; }
    try { gameState.today = await getToday(); } catch { /* cached */ }

    const stats = gameState.today?.stats;
    topBar(this, stats?.streak ?? reveal.newStreak);
    label(this, LAYOUT.padX, LAYOUT.contentTop, 'Session summary');

    const items: [string, string][] = [
      ['Answer', String(reveal.userValue ?? '—')],
      ['Median', String(Math.round(reveal.median))],
      ['Proximity', `${reveal.userProximity}%`],
      ['Points', String(reveal.pointsEarned)],
    ];
    items.forEach(([cap, val], i) => {
      const x = i % 2 === 0 ? 130 : 350;
      const y = 130 + Math.floor(i / 2) * 92;
      const card = createCard(this, x, y, 168, 76);
      card.add(this.add.text(0, -12, cap.toUpperCase(), { fontFamily: FONT.body, fontSize: TYPE.micro, color: TEXT.low, letterSpacing: 1 }).setOrigin(0.5));
      card.add(this.add.text(0, 14, val, { fontFamily: FONT.mono, fontSize: TYPE.section, color: TEXT.high, fontStyle: '500' }).setOrigin(0.5));
    });

    const rank = stats?.rank ?? reveal.rankAfter;
    this.add.text(GAME_WIDTH / 2, 350, RANK_LABELS[rank].replace(/^[^\s]+\s/, ''), {
      fontFamily: FONT.display, fontSize: TYPE.section, color: TEXT.amber, fontStyle: '600',
    }).setOrigin(0.5);

    const next = nextRankThreshold(rank);
    if (next && stats) {
      const pct = Math.min(100, ((stats.totalScore - RANK_THRESHOLDS[rank]) / (next - RANK_THRESHOLDS[rank])) * 100);
      const bar = this.add.graphics();
      bar.fillStyle(0x2a2740, 1);
      bar.fillRoundedRect(LAYOUT.padX, 378, GAME_WIDTH - LAYOUT.padX * 2, 5, 3);
      bar.fillStyle(0xf5a623, 1);
      bar.fillRoundedRect(LAYOUT.padX, 378, (GAME_WIDTH - LAYOUT.padX * 2) * pct / 100, 5, 3);
      this.add.text(GAME_WIDTH / 2, 396, `${next - stats.totalScore} pts to next tier`, { fontFamily: FONT.body, fontSize: TYPE.caption, color: TEXT.mid }).setOrigin(0.5);
    }

    this.add.text(GAME_WIDTH / 2, 430, streakLabel(reveal.newStreak), {
      fontFamily: FONT.mono, fontSize: TYPE.body, color: TEXT.amber,
    }).setOrigin(0.5);

    const games = stats?.gamesPlayed ?? 0;
    if (games >= 7) {
      createButton(this, GAME_WIDTH / 2, 490, 'View profile', 200, () => fadeTransition(this, 'ProfileScene'), true, 'secondary');
    } else {
      this.add.text(GAME_WIDTH / 2, 490, `${7 - games} sessions until profile unlock`, { fontFamily: FONT.body, fontSize: TYPE.caption, color: TEXT.mid }).setOrigin(0.5);
    }

    createButton(this, GAME_WIDTH / 2, 550, 'Leaderboard', 160, () => fadeTransition(this, 'LeaderboardScene'), true, 'ghost');
    createButton(this, GAME_WIDTH / 2, 610, '← Lobby', 120, () => fadeTransition(this, 'LobbyScene'), true, 'ghost');

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 28, reveal.personalityUpdate, {
      fontFamily: FONT.body, fontSize: TYPE.caption, color: TEXT.mid, align: 'center', wordWrap: { width: LAYOUT.maxTextW },
    }).setOrigin(0.5);
  }
}
