import Phaser from 'phaser';
import { getLeaderboard } from '../api';
import { FONT, GAME_HEIGHT, GAME_WIDTH, LAYOUT, TEXT, TYPE } from '../config';
import type { LeaderboardEntry } from '../../shared/types';
import { beginScene } from '../sceneHelpers';
import {
  createButton,
  createCard,
  createLoader,
  fadeTransition,
  label,
  showError,
  topBar,
} from './UIComponents';

export class LeaderboardScene extends Phaser.Scene {
  constructor() {
    super('LeaderboardScene');
  }

  private tab: 'weekly' | 'alltime' = 'weekly';
  private listContainer!: Phaser.GameObjects.Container;
  private tabWeeklyBtn?: Phaser.GameObjects.Container;
  private tabAlltimeBtn?: Phaser.GameObjects.Container;

  create() {
    beginScene(this);
    topBar(this, 0);
    label(this, LAYOUT.padX, LAYOUT.contentTop, 'Rankings');

    this.renderTabs();

    this.listContainer = this.add.container(0, 0);
    createButton(this, GAME_WIDTH / 2, GAME_HEIGHT - 52, '← Lobby', 120, () => fadeTransition(this, 'LobbyScene'), true, 'ghost');
    this.loadBoard();
  }

  private renderTabs() {
    this.tabWeeklyBtn?.destroy();
    this.tabAlltimeBtn?.destroy();
    this.tabWeeklyBtn = createButton(this, 130, 108, 'This week', 120, () => this.switchTab('weekly'), true, this.tab === 'weekly' ? 'primary' : 'secondary');
    this.tabAlltimeBtn = createButton(this, 350, 108, 'All time', 120, () => this.switchTab('alltime'), true, this.tab === 'alltime' ? 'primary' : 'secondary');
  }

  private switchTab(tab: 'weekly' | 'alltime') {
    if (this.tab === tab) return;
    this.tab = tab;
    this.renderTabs();
    this.loadBoard();
  }

  private async loadBoard() {
    this.listContainer.removeAll(true);
    const loading = createLoader(this, GAME_WIDTH / 2, 300);
    this.listContainer.add(loading);

    try {
      const { entries } = await getLeaderboard(this.tab, 10);
      loading.destroy();
      if (entries.length === 0) {
        this.listContainer.add(this.add.text(GAME_WIDTH / 2, 260, 'The hive is silent. Cast the first vote.', {
          fontFamily: FONT.display,
          fontSize: TYPE.body,
          color: TEXT.mid,
          align: 'center',
          wordWrap: { width: 320 },
        }).setOrigin(0.5));
        this.listContainer.add(
          createButton(this, GAME_WIDTH / 2, 320, 'Vote on today\'s question →', GAME_WIDTH - LAYOUT.padX * 2, () =>
            fadeTransition(this, 'LobbyScene'), true, 'primary')
        );
      } else {
        entries.forEach((e, i) => this.renderRow(e, 160 + i * 44));
      }
    } catch {
      loading.destroy();
      showError(this, 'Could not load leaderboard');
    }
  }

  private renderRow(entry: LeaderboardEntry, y: number) {
    const row = createCard(this, GAME_WIDTH / 2, y, GAME_WIDTH - LAYOUT.padX * 2, 38, entry.rank === 1);
    this.listContainer.add(row);
    const rankColor = entry.rank === 1 ? TEXT.amber : entry.rank === 2 ? '#A8A8B0' : entry.rank === 3 ? '#B8864E' : TEXT.low;
    this.listContainer.add(this.add.text(LAYOUT.padX + 12, y, String(entry.rank).padStart(2, '0'), {
      fontFamily: FONT.mono, fontSize: TYPE.caption, color: rankColor, fontStyle: '700',
    }).setOrigin(0, 0.5));
    this.listContainer.add(this.add.text(LAYOUT.padX + 44, y, entry.username.slice(0, 14), {
      fontFamily: FONT.body, fontSize: TYPE.caption, color: TEXT.high,
    }).setOrigin(0, 0.5));
    this.listContainer.add(this.add.text(GAME_WIDTH - LAYOUT.padX - 12, y, String(entry.score), {
      fontFamily: FONT.mono, fontSize: TYPE.caption, color: TEXT.amber,
    }).setOrigin(1, 0.5));
  }
}
