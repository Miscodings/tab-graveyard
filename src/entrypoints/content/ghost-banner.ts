import type { ArchivedTab } from '../../shared/types';
import { formatRelativeDate } from '../../utils/time';
import { GHOST_BANNER_TIMEOUT_MS } from '../../shared/constants';

let activeBanner: HTMLElement | null = null;

export async function mountGhostBanner(tab: ArchivedTab) {
  // Only one banner at a time
  if (activeBanner) activeBanner.remove();

  const host = document.createElement('div');
  host.id = 'tab-graveyard-ghost-host';
  host.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    z-index: 2147483647;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  `;

  const shadow = host.attachShadow({ mode: 'closed' });

  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      .ghost-banner {
        position: relative;
        background: linear-gradient(135deg, rgba(15, 10, 30, 0.97) 0%, rgba(25, 15, 50, 0.97) 100%);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1px solid rgba(139, 92, 246, 0.4);
        border-radius: 16px;
        padding: 14px 16px;
        width: 320px;
        box-shadow:
          0 8px 32px rgba(0, 0, 0, 0.6),
          0 0 0 1px rgba(139, 92, 246, 0.15),
          inset 0 1px 0 rgba(255, 255, 255, 0.05);
        animation: slideUp 0.4s cubic-bezier(0.19, 1, 0.22, 1) forwards;
        color: #e8e8f0;
      }
      @keyframes slideUp {
        from { transform: translateY(20px); opacity: 0; }
        to   { transform: translateY(0);    opacity: 1; }
      }
      .ghost-banner.leaving {
        animation: slideDown 0.3s cubic-bezier(0.19, 1, 0.22, 1) forwards;
      }
      @keyframes slideDown {
        from { transform: translateY(0);    opacity: 1; }
        to   { transform: translateY(20px); opacity: 0; }
      }
      .header {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 10px;
      }
      .ghost-icon {
        font-size: 18px;
        opacity: 0.9;
        animation: float 3s ease-in-out infinite;
      }
      @keyframes float {
        0%, 100% { transform: translateY(0); }
        50%       { transform: translateY(-3px); }
      }
      .label {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: rgba(139, 92, 246, 0.9);
      }
      .dismiss {
        margin-left: auto;
        background: none;
        border: none;
        color: rgba(255, 255, 255, 0.3);
        cursor: pointer;
        font-size: 16px;
        line-height: 1;
        padding: 0 2px;
        transition: color 0.2s;
      }
      .dismiss:hover { color: rgba(255, 255, 255, 0.7); }
      .title {
        font-size: 13px;
        font-weight: 600;
        color: #e8e8f0;
        margin-bottom: 3px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .meta {
        font-size: 11px;
        color: rgba(255, 255, 255, 0.4);
        margin-bottom: 12px;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .favicon {
        width: 12px;
        height: 12px;
        border-radius: 2px;
        object-fit: cover;
      }
      .dot { opacity: 0.3; }
      .actions {
        display: flex;
        gap: 8px;
      }
      .btn {
        flex: 1;
        padding: 7px 12px;
        border-radius: 8px;
        border: none;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
        letter-spacing: 0.02em;
      }
      .btn-restore {
        background: rgba(139, 92, 246, 0.9);
        color: white;
      }
      .btn-restore:hover {
        background: rgba(139, 92, 246, 1);
        box-shadow: 0 0 16px rgba(139, 92, 246, 0.5);
      }
      .btn-dismiss {
        background: rgba(255, 255, 255, 0.06);
        color: rgba(255, 255, 255, 0.5);
        border: 1px solid rgba(255, 255, 255, 0.08);
      }
      .btn-dismiss:hover {
        background: rgba(255, 255, 255, 0.1);
        color: rgba(255, 255, 255, 0.7);
      }
      .progress-bar {
        position: absolute;
        bottom: 0;
        left: 0;
        height: 2px;
        background: linear-gradient(90deg, #8b5cf6, #6ee7b7);
        border-radius: 0 0 16px 16px;
        animation: shrink ${GHOST_BANNER_TIMEOUT_MS}ms linear forwards;
      }
      @keyframes shrink {
        from { width: 100%; }
        to   { width: 0%; }
      }
    </style>
    <div class="ghost-banner">
      <div class="header">
        <span class="ghost-icon">👻</span>
        <span class="label">You've seen this before</span>
        <button class="dismiss" aria-label="Dismiss">×</button>
      </div>
      <div class="title" title="${escapeHtml(tab.title)}">${escapeHtml(tab.title)}</div>
      <div class="meta">
        ${tab.favicon ? `<img class="favicon" src="${tab.favicon}" alt="" />` : ''}
        <span>${escapeHtml(new URL(tab.url).hostname)}</span>
        <span class="dot">•</span>
        <span>archived ${formatRelativeDate(tab.archivedAt)}</span>
      </div>
      <div class="actions">
        <button class="btn btn-restore">Restore Tab</button>
        <button class="btn btn-dismiss">Not now</button>
      </div>
      <div class="progress-bar"></div>
    </div>
  `;

  const banner = shadow.querySelector('.ghost-banner') as HTMLElement;

  const dismiss = () => {
    banner.classList.add('leaving');
    setTimeout(() => host.remove(), 300);
    activeBanner = null;
  };

  shadow.querySelector('.dismiss')!.addEventListener('click', dismiss);
  shadow.querySelector('.btn-dismiss')!.addEventListener('click', dismiss);

  shadow.querySelector('.btn-restore')!.addEventListener('click', async () => {
    chrome.runtime.sendMessage({
      type: 'RESTORE_TAB',
      payload: { archivedTabId: tab.id },
    });
    dismiss();
  });

  // Auto-dismiss after timeout
  setTimeout(dismiss, GHOST_BANNER_TIMEOUT_MS);

  document.documentElement.appendChild(host);
  activeBanner = host;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
