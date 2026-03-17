import { defineContentScript } from 'wxt/sandbox';
import { compress } from '../../utils/compression';
import { GHOST_BANNER_TIMEOUT_MS, GHOST_CONTENT_SNIPPET_LENGTH } from '../../shared/constants';
import type { ArchivedTab } from '../../shared/types';

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  cssInjectionMode: 'ui',

  async main(ctx) {
    // ── EXTRACT_CONTENT handler ────────────────────────────────────────────
    ctx.addEventListener(window, 'message', () => {}); // keep ctx alive

    chrome.runtime.onMessage.addListener(
      (message: { type: string }, _sender, sendResponse: (res: unknown) => void) => {
        if (message.type !== 'EXTRACT_CONTENT') return false;

        const fullText = document.body?.innerText ?? '';
        const embedText = fullText.slice(0, 2000);
        const snapshot = compress(fullText);

        sendResponse({ text: embedText, snapshot });
        return false;
      },
    );

    // ── PAGE_LOAD_SIGNAL — ghost engine ────────────────────────────────────
    // Wait briefly to let the page settle before sending the signal
    await delay(1500);

    if (!ctx.isInvalid) {
      await sendPageLoadSignal(ctx);
    }
  },
});

async function sendPageLoadSignal(ctx: { isInvalid: boolean }) {
  const url = location.href;
  const title = document.title;
  const snippet = (document.body?.innerText ?? '').slice(0, GHOST_CONTENT_SNIPPET_LENGTH);

  if (!title || url.startsWith('chrome://') || url.startsWith('chrome-extension://')) return;

  try {
    const response = await sendMessage('PAGE_LOAD_SIGNAL', { url, title, snippet });
    if (response?.ghostMatch && !ctx.isInvalid) {
      await showGhostBanner(response.ghostMatch);
    }
  } catch {
    // Background may not be awake yet — that's fine
  }
}

function sendMessage<T>(type: string, payload: T): Promise<{ ghostMatch: ArchivedTab | null }> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), 5000);
    chrome.runtime.sendMessage({ type, payload }, response => {
      clearTimeout(timer);
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else resolve(response);
    });
  });
}

// ── Ghost Banner ─────────────────────────────────────────────────────────────

async function showGhostBanner(tab: ArchivedTab) {
  // Dynamically import so it's only loaded when needed
  const { mountGhostBanner } = await import('./ghost-banner');
  await mountGhostBanner(tab);
}

// ── Utils ─────────────────────────────────────────────────────────────────────

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
