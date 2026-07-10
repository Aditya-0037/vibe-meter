import Phaser from 'phaser';
import { ensureToday } from '../api';
import { FONT, GAME_HEIGHT, GAME_WIDTH, TEXT, TYPE } from '../config';
import { drawMeterLogo, fadeTransition } from './UIComponents';
import { beginScene } from '../sceneHelpers';
// #region agent log
import { dbg } from '../_debug';
// #endregion

export class PreloadScene extends Phaser.Scene {
  private barGfx!: Phaser.GameObjects.Graphics;
  private dataReady = false;
  private animDone = false;

  constructor() {
    super('PreloadScene');
  }

  create() {
    // #region agent log
    dbg('C', 'PreloadScene.create', 'enter', {
      canvasW: this.scale.canvas?.width, canvasH: this.scale.canvas?.height,
      displayW: this.scale.displaySize?.width, displayH: this.scale.displaySize?.height,
    });
    // #endregion
    beginScene(this);
    const logo = this.add.graphics();
    drawMeterLogo(logo, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 80, 2, 0x7c6fee);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20, 'Vibe Meter', {
      fontFamily: FONT.display,
      fontSize: '32px',
      color: TEXT.high,
      fontStyle: '600',
      align: 'center',
      wordWrap: { width: GAME_WIDTH - 64 },
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 16, 'Calibrated crowd consensus', {
      fontFamily: FONT.body,
      fontSize: TYPE.caption,
      color: TEXT.mid,
    }).setOrigin(0.5);

    this.barGfx = this.add.graphics();
    const barW = 180;
    const barY = GAME_HEIGHT / 2 + 56;
    const progress = { v: 0 };

    void ensureToday()
      .then((r) => {
        // #region agent log
        dbg('D', 'PreloadScene.ensureToday', 'ok', { qid: r?.question?.id, hasSub: r?.hasSubmitted });
        // #endregion
      })
      .catch((err) => {
        // #region agent log
        dbg('D', 'PreloadScene.ensureToday', 'err', { err: String(err) });
        // #endregion
      })
      .finally(() => {
        this.dataReady = true;
        this.tryAdvance();
      });

    this.tweens.add({
      targets: progress,
      v: 1,
      duration: 1200,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        this.barGfx.clear();
        this.barGfx.fillStyle(0x2a2740, 0.8);
        this.barGfx.fillRoundedRect(GAME_WIDTH / 2 - barW / 2, barY, barW, 3, 2);
        this.barGfx.fillStyle(0xf5a623, 1);
        this.barGfx.fillRoundedRect(GAME_WIDTH / 2 - barW / 2, barY, barW * progress.v, 3, 2);
      },
      onComplete: () => {
        this.animDone = true;
        this.tryAdvance();
      },
    });
  }

  private tryAdvance() {
    if (!this.dataReady || !this.animDone || !this.scene.isActive('PreloadScene')) return;
    fadeTransition(this, 'LobbyScene');
  }
}
