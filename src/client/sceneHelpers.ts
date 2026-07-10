import Phaser from 'phaser';
import { ensureToday, gameState } from './api';
import { drawSceneBackground } from './scenes/UIComponents';

/** Standard scene entry — resets camera and draws background. */
export function beginScene(scene: Phaser.Scene): void {
  drawSceneBackground(scene);
  scene.cameras.main.setAlpha(1);
  scene.cameras.main.fadeIn(300);
}

/** Load today's question or redirect to lobby on failure. */
export async function requireToday(scene: Phaser.Scene): Promise<boolean> {
  try {
    await ensureToday();
    return true;
  } catch {
    scene.scene.start('LobbyScene');
    return false;
  }
}

export function todayStreak(): number {
  return gameState.today?.stats.streak ?? 0;
}

/** Force iframe / webview parent to give Phaser a real height. */
export function sizeGameContainer(container: HTMLElement): void {
  container.style.width = '100%';
  container.style.height = '100%';
}

export function clearBootStatus(): void {
  document.getElementById('boot-status')?.remove();
}
