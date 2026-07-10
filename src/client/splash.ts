import { getWebViewMode, navigateTo, requestExpandedMode } from '@devvit/web/client';

function expandToGame(e: Event) {
  e.preventDefault();
  e.stopPropagation();
  const btn = document.getElementById('start-button');
  try {
    console.log('[Vibe Meter][splash] requestExpandedMode', {
      type: (e as MouseEvent).type,
      isTrusted: (e as MouseEvent).isTrusted,
      mode: getWebViewMode(),
    });
    requestExpandedMode(e as MouseEvent, 'game');
    if (btn) btn.textContent = 'Opening…';
  } catch (err) {
    console.error('[Vibe Meter][splash] expand failed', err);
    if (btn) btn.textContent = 'Tap to play';
  }
}

function init() {
  const startButton = document.getElementById('start-button');
  startButton?.addEventListener('click', expandToGame);

  document.getElementById('docs-link')?.addEventListener('click', () => {
    navigateTo('https://developers.reddit.com/docs');
  });
  document.getElementById('playtest-link')?.addEventListener('click', () => {
    navigateTo('https://www.reddit.com/r/Devvit');
  });
  document.getElementById('discord-link')?.addEventListener('click', () => {
    navigateTo('https://discord.com/invite/R7yu2wh9Qz');
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
