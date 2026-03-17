import { getDb } from './client';
import { STORE_TABS } from '../../shared/constants';
import type { ArchivedTab } from '../../shared/types';

export async function insertTab(tab: ArchivedTab): Promise<void> {
  const db = await getDb();
  await db.put(STORE_TABS, tab);
}

export async function getTabById(id: string): Promise<ArchivedTab | undefined> {
  const db = await getDb();
  return db.get(STORE_TABS, id);
}

export async function getAllTabs(): Promise<ArchivedTab[]> {
  const db = await getDb();
  return db.getAll(STORE_TABS);
}

/** Return only { id, embedding } pairs — used for ghost matching without loading full tabs. */
export async function getAllEmbeddings(): Promise<{ id: string; embedding: number[] }[]> {
  const db = await getDb();
  const tx = db.transaction(STORE_TABS, 'readonly');
  const store = tx.objectStore(STORE_TABS);
  const results: { id: string; embedding: number[] }[] = [];

  let cursor = await store.openCursor();
  while (cursor) {
    const { id, embedding } = cursor.value;
    if (embedding && embedding.length > 0) {
      results.push({ id, embedding });
    }
    cursor = await cursor.continue();
  }

  return results;
}

export async function getTabsByCluster(clusterId: string): Promise<ArchivedTab[]> {
  const db = await getDb();
  return db.getAllFromIndex(STORE_TABS, 'byCluster', clusterId);
}

export async function updateTab(tab: ArchivedTab): Promise<void> {
  const db = await getDb();
  await db.put(STORE_TABS, tab);
}

export async function updateTabCluster(id: string, clusterId: string): Promise<void> {
  const db = await getDb();
  const tab = await db.get(STORE_TABS, id);
  if (tab) {
    tab.clusterId = clusterId;
    await db.put(STORE_TABS, tab);
  }
}

export async function markTabRestored(id: string): Promise<void> {
  const db = await getDb();
  const tab = await db.get(STORE_TABS, id);
  if (tab) {
    tab.restoredAt = Date.now();
    await db.put(STORE_TABS, tab);
  }
}

export async function deleteTab(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_TABS, id);
}

export async function deleteAllTabs(): Promise<void> {
  const db = await getDb();
  await db.clear(STORE_TABS);
}

export async function searchTabs(query: string): Promise<ArchivedTab[]> {
  const all = await getAllTabs();
  const lower = query.toLowerCase();
  return all.filter(
    t =>
      t.title?.toLowerCase().includes(lower) ||
      t.url?.toLowerCase().includes(lower),
  );
}

export async function getStats() {
  const all = await getAllTabs();
  const now = Date.now();
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;

  return {
    totalArchived: all.length,
    archivedThisWeek: all.filter(t => t.archivedAt >= weekAgo).length,
    restoredThisWeek: all.filter(t => t.restoredAt != null && t.restoredAt >= weekAgo).length,
    oldestArchivedAt: all.length > 0 ? Math.min(...all.map(t => t.archivedAt)) : null,
  };
}
