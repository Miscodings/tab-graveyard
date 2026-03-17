import { openDB, type IDBPDatabase } from 'idb';
import { DB_NAME, DB_VERSION, STORE_TABS, STORE_CLUSTERS } from '../../shared/constants';
import type { TabGraveyardSchema } from './schema';

let dbPromise: Promise<IDBPDatabase<TabGraveyardSchema>> | null = null;

export function getDb(): Promise<IDBPDatabase<TabGraveyardSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<TabGraveyardSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_TABS)) {
          const tabStore = db.createObjectStore(STORE_TABS, { keyPath: 'id' });
          tabStore.createIndex('byCluster', 'clusterId');
          tabStore.createIndex('byArchivedAt', 'archivedAt');
          tabStore.createIndex('byUrl', 'url');
        }

        if (!db.objectStoreNames.contains(STORE_CLUSTERS)) {
          db.createObjectStore(STORE_CLUSTERS, { keyPath: 'id' });
        }
      },
      blocked() {
        console.warn('[TabGraveyard] DB upgrade blocked — another tab is open');
      },
    });
  }
  return dbPromise;
}
