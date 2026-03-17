import { defineBackground } from 'wxt/sandbox';
import {
  ALARM_STALE_CHECK,
  ALARM_WEEKLY_DIGEST,
  OFFSCREEN_URL,
  SNAPSHOT_EMBED_LIMIT,
} from '../shared/constants';
import { findBestMatch } from '../shared/cosine';
import { clusterEmbeddings, generateClusterLabel, getOptimalK } from '../shared/kmeans';
import { insertTab, getAllTabs, getAllEmbeddings, getTabById, markTabRestored, deleteTab, getStats, updateTabCluster } from '../lib/db/tabs';
import { upsertCluster, clearAllClusters, getAllClusters } from '../lib/db/clusters';
import { getSettings } from '../lib/storage/settings';
import { touchTab, removeTab, getTabVisits } from '../lib/storage/tabVisits';
import { isExcluded, isArchivableUrl, extractDomain } from '../utils/domain';
import { compress } from '../utils/compression';
import { generateId } from '../utils/ids';
import type { ArchivedTab, Cluster } from '../shared/types';

export default defineBackground({
  type: 'module',
  main() {
    // ── Setup on install ────────────────────────────────────────────────────
    chrome.runtime.onInstalled.addListener(async ({ reason }) => {
      if (reason === 'install') {
        console.log('[TabGraveyard] Extension installed');
        await setupAlarms();
        // Touch all currently open tabs so we don't immediately archive them
        const tabs = await chrome.tabs.query({});
        for (const tab of tabs) {
          if (tab.id) await touchTab(tab.id);
        }
      }
    });

    chrome.runtime.onStartup.addListener(async () => {
      await setupAlarms();
    });

    // ── Tab lifecycle tracking ───────────────────────────────────────────────
    chrome.tabs.onActivated.addListener(async ({ tabId }) => {
      await touchTab(tabId);
    });

    chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
      if (changeInfo.status === 'complete') {
        await touchTab(tabId);
      }
    });

    chrome.tabs.onRemoved.addListener(async tabId => {
      await removeTab(tabId);
    });

    // ── Alarms ──────────────────────────────────────────────────────────────
    chrome.alarms.onAlarm.addListener(async alarm => {
      if (alarm.name === ALARM_STALE_CHECK) {
        await handleStaleCheck();
      } else if (alarm.name === ALARM_WEEKLY_DIGEST) {
        await handleWeeklyDigest();
      }
    });

    // ── Message handlers ────────────────────────────────────────────────────
    chrome.runtime.onMessage.addListener(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (message: any, sender: chrome.runtime.MessageSender, sendResponse: (res: any) => void): boolean => {
        if (!message?.type) return false;
        // EMBED_TEXT is handled by offscreen document directly
        if (message.type === 'EMBED_TEXT') return false;

        handleMessage(message, sender, sendResponse);
        return true; // Always keep channel open for async response
      },
    );
  },
});

// ── Alarm setup ─────────────────────────────────────────────────────────────

async function setupAlarms() {
  // Check staleness every 60 minutes
  const existing = await chrome.alarms.get(ALARM_STALE_CHECK);
  if (!existing) {
    chrome.alarms.create(ALARM_STALE_CHECK, { periodInMinutes: 60 });
  }

  // Weekly digest: every 7 days
  const digestAlarm = await chrome.alarms.get(ALARM_WEEKLY_DIGEST);
  if (!digestAlarm) {
    chrome.alarms.create(ALARM_WEEKLY_DIGEST, { periodInMinutes: 10_080 });
  }
}

// ── Core message dispatcher ──────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function handleMessage(message: any, sender: chrome.runtime.MessageSender, sendResponse: (res: any) => void) {
  try {
    switch (message.type as string) {
      case 'PAGE_LOAD_SIGNAL': {
        const { url, title, snippet } = message.payload as MessageMap['PAGE_LOAD_SIGNAL']['request'];
        const settings = await getSettings();

        if (!isExcluded(url, settings.excludedDomains)) {
          const text = `${title} ${snippet}`;
          const embedding = await getEmbedding(text);

          if (embedding) {
            const candidates = await getAllEmbeddings();
            const best = findBestMatch(embedding, candidates, settings.ghostThreshold);

            if (best) {
              const archivedTab = await getTabById(best.id);
              (sendResponse as (res: MessageMap['PAGE_LOAD_SIGNAL']['response']) => void)({
                ghostMatch: archivedTab ?? null,
              });
              return;
            }
          }
        }
        (sendResponse as (res: MessageMap['PAGE_LOAD_SIGNAL']['response']) => void)({
          ghostMatch: null,
        });
        break;
      }

      case 'ARCHIVE_NOW': {
        const { tabId } = message.payload as MessageMap['ARCHIVE_NOW']['request'];
        let archived = 0;
        if (tabId != null) {
          const success = await archiveTab(tabId);
          if (success) archived = 1;
        } else {
          // Archive all stale tabs immediately
          archived = await handleStaleCheck();
        }
        (sendResponse as (res: MessageMap['ARCHIVE_NOW']['response']) => void)({ archived });
        break;
      }

      case 'GET_STATS': {
        const stats = await getStats();
        const clusters = await getAllClusters();
        (sendResponse as (res: MessageMap['GET_STATS']['response']) => void)({
          ...stats,
          clusterCount: clusters.length,
        });
        break;
      }

      case 'RESTORE_TAB': {
        const { archivedTabId } = message.payload as MessageMap['RESTORE_TAB']['request'];
        const tab = await getTabById(archivedTabId);
        if (tab) {
          await chrome.tabs.create({ url: tab.url, active: true });
          await markTabRestored(archivedTabId);
          (sendResponse as (res: MessageMap['RESTORE_TAB']['response']) => void)({ success: true });
        } else {
          (sendResponse as (res: MessageMap['RESTORE_TAB']['response']) => void)({ success: false });
        }
        break;
      }

      case 'DELETE_TAB': {
        const { archivedTabId } = message.payload as MessageMap['DELETE_TAB']['request'];
        await deleteTab(archivedTabId);
        (sendResponse as (res: MessageMap['DELETE_TAB']['response']) => void)({ success: true });
        break;
      }

      case 'TRIGGER_CLUSTER': {
        const count = await runClustering();
        (sendResponse as (res: MessageMap['TRIGGER_CLUSTER']['response']) => void)({
          clusterCount: count,
        });
        break;
      }

      default:
        console.warn('[TabGraveyard] Unknown message type:', message.type);
    }
  } catch (err) {
    console.error('[TabGraveyard] Error handling message', message.type, err);
  }
}

// ── Staleness check ──────────────────────────────────────────────────────────

async function handleStaleCheck(): Promise<number> {
  const settings = await getSettings();
  if (!settings.autoArchive) return 0;

  const visits = await getTabVisits();
  const staleThreshold = settings.staleDays * 24 * 60 * 60 * 1000;
  const now = Date.now();

  const allTabs = await chrome.tabs.query({});
  let archived = 0;

  for (const tab of allTabs) {
    if (!tab.id || !tab.url) continue;
    if (!isArchivableUrl(tab.url)) continue;
    if (isExcluded(tab.url, settings.excludedDomains)) continue;
    if (tab.audible || tab.mutedInfo?.muted === false) continue; // Don't archive playing audio tabs

    const lastVisited = visits[String(tab.id)] ?? tab.lastAccessed ?? 0;
    const age = now - lastVisited;

    if (age >= staleThreshold) {
      const success = await archiveTab(tab.id);
      if (success) archived++;
    }
  }

  if (archived > 0) {
    await runClustering();
    console.log(`[TabGraveyard] Archived ${archived} stale tabs`);
  }

  return archived;
}

// ── Archive a single tab ─────────────────────────────────────────────────────

async function archiveTab(tabId: number): Promise<boolean> {
  let tabInfo: chrome.tabs.Tab | undefined;
  try {
    tabInfo = await chrome.tabs.get(tabId);
  } catch {
    return false;
  }

  if (!tabInfo?.url || !isArchivableUrl(tabInfo.url)) return false;

  // Extract page content
  let text = '';
  let snapshot = '';
  try {
    const result = await chrome.tabs.sendMessage(tabId, {
      type: 'EXTRACT_CONTENT',
      payload: {},
    });
    if (result) {
      text = result.text ?? '';
      snapshot = result.snapshot ?? compress(text);
    }
  } catch {
    // Content script might not be injected (e.g., PDF, new tab page)
    snapshot = compress(`${tabInfo.title ?? ''}\n${tabInfo.url ?? ''}`);
    text = `${tabInfo.title ?? ''} ${tabInfo.url ?? ''}`;
  }

  // Get embedding
  const embedText = `${tabInfo.title ?? ''} ${text.slice(0, SNAPSHOT_EMBED_LIMIT)}`;
  const embedding = await getEmbedding(embedText);

  const archivedTab: ArchivedTab = {
    id: generateId(),
    url: tabInfo.url,
    title: tabInfo.title ?? tabInfo.url,
    favicon: tabInfo.favIconUrl,
    archivedAt: Date.now(),
    lastVisitedAt: Date.now(),
    snapshot,
    embedding: embedding ?? [],
    clusterId: undefined,
    ghostScore: undefined,
    restoredAt: undefined,
  };

  await insertTab(archivedTab);
  await removeTab(tabId);

  try {
    await chrome.tabs.remove(tabId);
  } catch {
    // Tab might already be closed
  }

  return true;
}

// ── Clustering ───────────────────────────────────────────────────────────────

async function runClustering(): Promise<number> {
  const settings = await getSettings();
  const tabs = await getAllTabs();

  if (tabs.length < 2) return 0;

  const k = getOptimalK(tabs.length, settings.maxClusters);
  const assignments = clusterEmbeddings(tabs, k);

  if (assignments.length === 0) return 0;

  // Group by cluster
  const clusterGroups = new Map<number, ArchivedTab[]>();
  for (const { tabId, clusterId } of assignments) {
    const tab = tabs.find(t => t.id === tabId);
    if (!tab) continue;
    if (!clusterGroups.has(clusterId)) clusterGroups.set(clusterId, []);
    clusterGroups.get(clusterId)!.push(tab);
  }

  await clearAllClusters();

  for (const [clusterIndex, clusterTabs] of clusterGroups) {
    const label = generateClusterLabel(clusterTabs.map(t => t.title));
    const clusterId = generateId();

    // Compute centroid as mean of tab embeddings
    const dim = clusterTabs[0].embedding.length;
    const centroid = new Array<number>(dim).fill(0);
    for (const tab of clusterTabs) {
      for (let i = 0; i < dim; i++) centroid[i] += tab.embedding[i];
    }
    for (let i = 0; i < dim; i++) centroid[i] /= clusterTabs.length;

    const cluster: Cluster = {
      id: clusterId,
      label,
      centroid,
      tabIds: clusterTabs.map(t => t.id),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await upsertCluster(cluster);

    for (const tab of clusterTabs) {
      await updateTabCluster(tab.id, clusterId);
    }
  }

  return clusterGroups.size;
}

// ── Weekly digest notification ───────────────────────────────────────────────

async function handleWeeklyDigest() {
  const settings = await getSettings();
  if (!settings.weeklyDigest) return;

  const stats = await getStats();

  chrome.notifications.create({
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon128.png'),
    title: '🦴 Tab Graveyard — Weekly Report',
    message:
      `You archived ${stats.archivedThisWeek} tabs this week` +
      (stats.restoredThisWeek > 0
        ? ` and restored ${stats.restoredThisWeek} of them.`
        : ' and never needed any of them.') +
      ` Total in graveyard: ${stats.totalArchived}.`,
  });
}

// ── Offscreen document management ────────────────────────────────────────────

let offscreenCreating: Promise<void> | null = null;

async function ensureOffscreen(): Promise<void> {
  const url = chrome.runtime.getURL(OFFSCREEN_URL);

  // Chrome 116+ API
  if ('getContexts' in chrome.runtime) {
    const contexts = await (chrome.runtime as unknown as {
      getContexts: (filter: object) => Promise<{ contextType: string; documentUrl: string }[]>;
    }).getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
      documentUrls: [url],
    });
    if (contexts.length > 0) return;
  }

  if (offscreenCreating) {
    await offscreenCreating;
    return;
  }

  offscreenCreating = chrome.offscreen
    .createDocument({
      url: OFFSCREEN_URL,
      reasons: [chrome.offscreen.Reason.DOM_PARSER],
      justification: 'Run ONNX embedding model for semantic tab search',
    })
    .finally(() => {
      offscreenCreating = null;
    });

  await offscreenCreating;
}

async function getEmbedding(text: string): Promise<number[] | null> {
  try {
    await ensureOffscreen();
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => reject(new Error('Embedding timeout')), 30_000);
      chrome.runtime.sendMessage(
        { type: 'EMBED_TEXT', payload: { text }, target: 'offscreen' },
        response => {
          clearTimeout(timeoutId);
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(response?.embedding ?? null);
          }
        },
      );
    });
  } catch (err) {
    console.warn('[TabGraveyard] Embedding failed (will archive without embedding):', err);
    return null;
  }
}
