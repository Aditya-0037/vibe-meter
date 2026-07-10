import { getWebViewMode, requestExpandedMode } from '@devvit/web/client';

export function isInlineView(): boolean {
  try {
    const devvit = (window as Window & { devvit?: unknown }).devvit;
    if (!devvit) return false;
    return getWebViewMode() === 'inline';
  } catch {
    return false;
  }
}

function expandToGame(e: Event) {
  e.preventDefault();
  e.stopPropagation();
  const btn = document.getElementById('expand-btn');
  try {
    requestExpandedMode(e as MouseEvent, 'game');
    if (btn) btn.textContent = 'Opening…';
  } catch (err) {
    console.error('[Vibe Meter][inline] expand failed', err);
    if (btn) btn.textContent = 'Tap to play';
  }
}

export function mountInlineSplash(): void {
  const splash = document.getElementById('inline-splash');
  const app = document.getElementById('app');
  if (!splash) return;

  splash.style.display = 'flex';
  if (app) app.style.display = 'none';

  const btn = document.getElementById('expand-btn');
  if (!btn || btn.dataset.bound) return;
  btn.dataset.bound = '1';
  // Devvit only accepts trusted `click` events for expand.
  btn.addEventListener('click', expandToGame);
}

export function hideInlineSplash(): void {
  const splash = document.getElementById('inline-splash');
  if (splash) splash.style.display = 'none';
  const app = document.getElementById('app');
  if (app) app.style.display = 'block';
}
