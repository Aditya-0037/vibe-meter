import Phaser from 'phaser';
import { gameState } from '../api';
import { COLORS, FONT, GAME_WIDTH, LAYOUT, TEXT, TYPE } from '../config';
import type { Theme } from '../../shared/types';
import { beginScene } from '../sceneHelpers';
import { createButton, createCard, fadeTransition, label, topBar } from './UIComponents';

type Archetype = { name: string; desc: string };

function computeArchetype(stats: NonNullable<typeof gameState.today>['stats']): Archetype {
  const dirs = stats.personalityDirection;
  const devs = stats.personalityData;
  const avgDev = (devs.foodAvg + devs.moneyAvg + devs.socialAvg + devs.techAvg + devs.generalAvg) / 5;
  const avgDir = (dirs.food + dirs.money + dirs.social + dirs.tech + dirs.general) / 5;
  if (avgDev < 8) return { name: 'Centrist', desc: 'You consistently align with community consensus.' };
  if (avgDev > 25) return { name: 'Contrarian', desc: 'You often diverge from where the crowd lands.' };
  if (avgDir > 12) return { name: 'Optimist', desc: 'Your readings skew higher than the median.' };
  if (avgDir < -12) return { name: 'Realist', desc: 'Your readings skew lower than the median.' };
  return { name: 'Specialist', desc: 'Calibrated on some themes, outlier on others.' };
}

export class ProfileScene extends Phaser.Scene {
  constructor() {
    super('ProfileScene');
  }

  create() {
    beginScene(this);
    const stats = gameState.today?.stats;
    if (!stats || stats.gamesPlayed < 7) { fadeTransition(this, 'ScoreScene'); return; }

    topBar(this, stats.streak);
    label(this, LAYOUT.padX, LAYOUT.contentTop, 'Player profile');

    const archetype = computeArchetype(stats);
    const card = createCard(this, GAME_WIDTH / 2, 168, GAME_WIDTH - LAYOUT.padX * 2, 110);
    card.add(this.add.text(0, -24, archetype.name, { fontFamily: FONT.display, fontSize: TYPE.section, color: TEXT.amber, fontStyle: '600' }).setOrigin(0.5));
    card.add(this.add.text(0, 12, archetype.desc, { fontFamily: FONT.body, fontSize: TYPE.caption, color: TEXT.mid, align: 'center', wordWrap: { width: 340 } }).setOrigin(0.5));

    const themes: Theme[] = ['food', 'money', 'social', 'tech', 'general'];
    themes.forEach((theme, i) => {
      const y = 260 + i * 46;
      const dev = stats.personalityData[`${theme}Avg` as keyof typeof stats.personalityData];
      const accuracy = Math.max(0, 100 - dev * 2);
      this.add.text(LAYOUT.padX, y, theme.charAt(0).toUpperCase() + theme.slice(1), { fontFamily: FONT.body, fontSize: TYPE.caption, color: TEXT.high }).setOrigin(0, 0.5);
      const bar = this.add.graphics();
      bar.fillStyle(0x2a2740, 1);
      bar.fillRoundedRect(120, y - 4, 240, 8, 4);
      const color = dev < 8 ? COLORS.success : dev < 20 ? 0xf5a623 : COLORS.danger;
      bar.fillStyle(color, 1);
      bar.fillRoundedRect(120, y - 4, (240 * accuracy) / 100, 8, 4);
      this.add.text(GAME_WIDTH - LAYOUT.padX, y, dev > 20 ? 'Outlier' : dev < 8 ? 'Calibrated' : 'Mixed', { fontFamily: FONT.body, fontSize: TYPE.micro, color: TEXT.low }).setOrigin(1, 0.5);
    });

    createButton(this, GAME_WIDTH / 2, 600, 'Copy summary', 200, () => {
      navigator.clipboard?.writeText(`Vibe Meter — ${archetype.name}: ${archetype.desc}`);
    }, true, 'secondary');
    createButton(this, GAME_WIDTH / 2, 660, '← Back', 100, () => fadeTransition(this, 'ScoreScene'), true, 'ghost');
  }
}
