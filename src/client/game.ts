import Phaser from 'phaser';
import { getWebViewMode } from '@devvit/web/client';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from './config';
import { hideInlineSplash, isInlineView, mountInlineSplash } from './inlineSplash';
import { clearBootStatus, sizeGameContainer } from './sceneHelpers';
// #region agent log
import { dbg } from './_debug';
// #endregion
import { PreloadScene } from './scenes/PreloadScene';
import { LobbyScene } from './scenes/LobbyScene';
import { DialScene } from './scenes/DialScene';
import { BetScene } from './scenes/BetScene';
import { WaitingScene } from './scenes/WaitingScene';
import { RevealScene } from './scenes/RevealScene';
import { ScoreScene } from './scenes/ScoreScene';
import { ProfileScene } from './scenes/ProfileScene';
import { LeaderboardScene } from './scenes/LeaderboardScene';
import { VoteScene } from './scenes/VoteScene';
import { HistoryScene } from './scenes/HistoryScene';

let game: Phaser.Game | null = null;
let expandWatchBound = false;

function logDevvitEnv(tag: string) {
  const w = window as Window & { devvit?: { entrypoints?: Record<string, string>; webViewMode?: unknown; token?: string } };
  const devvit = w.devvit;
  console.log(`[Vibe Meter][${tag}] env`, {
    hasDevvit: !!devvit,
    entrypoints: devvit?.entrypoints ? Object.keys(devvit.entrypoints) : null,
    webViewMode: devvit?.webViewMode,
    mode: devvit ? getWebViewMode() : null,
    tokenPresent: typeof devvit?.token === 'string' && devvit.token.length > 0,
  });
}

const sceneList = [
  PreloadScene,
  LobbyScene,
  DialScene,
  BetScene,
  WaitingScene,
  RevealScene,
  ScoreScene,
  ProfileScene,
  LeaderboardScene,
  VoteScene,
  HistoryScene,
];

function bootPhaser() {
  if (game) return;

  const container = document.getElementById('game-container');
  const app = document.getElementById('app');
  if (!container || !app) {
    // #region agent log
    dbg('B', 'game.ts:bootPhaser', 'missing container/app', { container: !!container, app: !!app });
    // #endregion
    console.error('[Vibe Meter] Missing #game-container');
    return;
  }

  logDevvitEnv('game');
  hideInlineSplash();
  app.style.display = 'block';
  sizeGameContainer(container);
  // #region agent log
  const rect = container.getBoundingClientRect();
  dbg('B/E', 'game.ts:bootPhaser', 'container ready', {
    w: rect.width, h: rect.height,
    innerW: window.innerWidth, innerH: window.innerHeight,
    dpr: window.devicePixelRatio,
  });
  // #endregion

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.CANVAS,
    parent: 'game-container',
    backgroundColor: COLORS.bg,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
    scene: sceneList,
  };

  const onResize = () => {
    sizeGameContainer(container);
    game?.scale.refresh();
  };

  try {
    game = new Phaser.Game(config);
    // #region agent log
    dbg('B', 'game.ts:bootPhaser', 'phaser CANVAS ok');
    // #endregion
    clearBootStatus();
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
  } catch (err) {
    // #region agent log
    dbg('B', 'game.ts:bootPhaser', 'phaser CANVAS failed', { err: String(err) });
    // #endregion
    console.warn('[Vibe Meter] CANVAS failed, trying AUTO', err);
    try {
      game = new Phaser.Game({ ...config, type: Phaser.AUTO });
      // #region agent log
      dbg('B', 'game.ts:bootPhaser', 'phaser AUTO ok');
      // #endregion
      clearBootStatus();
      window.addEventListener('resize', onResize);
      window.visualViewport?.addEventListener('resize', onResize);
    } catch (err2) {
      // #region agent log
      dbg('B', 'game.ts:bootPhaser', 'phaser AUTO failed', { err: String(err2) });
      // #endregion
      console.error('[Vibe Meter] Phaser failed to start', err2);
      const status = document.getElementById('boot-status');
      if (status) {
        status.textContent = 'Game failed to load. Refresh and try again.';
        status.style.pointerEvents = 'auto';
      }
    }
  }
}

function tryBootExpanded() {
  if (!isInlineView()) {
    bootPhaser();
  }
}

/** Devvit expands inline webviews via postMessage — we must react after the first boot check. */
function watchForExpandedMode() {
  if (expandWatchBound) return;
  expandWatchBound = true;

  window.addEventListener('message', (ev) => {
    const data = (ev as MessageEvent).data;
    if (data?.type !== 'devvit-message') return;
    if (data?.data?.immersiveModeEvent) {
      console.log('[Vibe Meter] immersive mode event', data.data.immersiveModeEvent);
      tryBootExpanded();
    }
  });

  window.addEventListener('focus', tryBootExpanded);

  // Mode can update shortly after initial script run.
  let attempts = 0;
  const poll = window.setInterval(() => {
    attempts += 1;
    if (!isInlineView()) {
      window.clearInterval(poll);
      bootPhaser();
    } else if (attempts >= 30) {
      window.clearInterval(poll);
    }
  }, 100);
}

function boot() {
  logDevvitEnv('boot');
  // #region agent log
  const w = window as Window & { devvit?: { webViewMode?: unknown; entrypoints?: Record<string, string> } };
  dbg('A', 'game.ts:boot', 'enter', {
    hasDevvit: !!w.devvit,
    rawMode: w.devvit?.webViewMode,
    mode: w.devvit ? getWebViewMode() : null,
    inline: isInlineView(),
    entrypoints: w.devvit?.entrypoints ? Object.keys(w.devvit.entrypoints) : null,
    href: location.href.slice(0, 80),
  });
  // #endregion

  if (isInlineView()) {
    mountInlineSplash();
    watchForExpandedMode();
    return;
  }

  bootPhaser();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

window.addEventListener('error', (e) => {
  // #region agent log
  dbg('B/C', 'game.ts:onerror', 'uncaught', {
    msg: e.message,
    file: (e as ErrorEvent).filename,
    line: (e as ErrorEvent).lineno,
    err: (e as ErrorEvent).error ? String((e as ErrorEvent).error) : undefined,
  });
  // #endregion
  console.error('[Vibe Meter] uncaught', e.error ?? e.message);
});

window.addEventListener('unhandledrejection', (e) => {
  // #region agent log
  dbg('D', 'game.ts:onrejection', 'unhandled', { reason: String(e.reason) });
  // #endregion
  console.error('[Vibe Meter] unhandled rejection', e.reason);
});
