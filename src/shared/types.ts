export interface ArchivedTab {
  id: string;
  url: string;
  title: string;
  favicon?: string;
  archivedAt: number;
  lastVisitedAt: number;
  snapshot: string;       // lz-compressed full page text
  embedding: number[];    // 384-dim float32 values
  clusterId?: string;
  ghostScore?: number;
  restoredAt?: number;
}

export interface Cluster {
  id: string;
  label: string;
  centroid: number[];
  tabIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  staleDays: number;
  ghostThreshold: number;
  maxClusters: number;
  weeklyDigest: boolean;
  autoArchive: boolean;
  excludedDomains: string[];
}

export interface Stats {
  totalArchived: number;
  archivedThisWeek: number;
  restoredThisWeek: number;
  clusterCount: number;
  oldestArchivedAt: number | null;
}

// ---- Message types ----

export type MessageMap = {
  PAGE_LOAD_SIGNAL: {
    request: { url: string; title: string; snippet: string };
    response: { ghostMatch: ArchivedTab | null };
  };
  EXTRACT_CONTENT: {
    request: Record<string, never>;
    response: { text: string; snapshot: string };
  };
  EMBED_TEXT: {
    request: { text: string };
    response: { embedding: number[] };
  };
  ARCHIVE_NOW: {
    request: { tabId?: number };
    response: { archived: number };
  };
  GET_STATS: {
    request: Record<string, never>;
    response: Stats;
  };
  RESTORE_TAB: {
    request: { archivedTabId: string };
    response: { success: boolean };
  };
  DELETE_TAB: {
    request: { archivedTabId: string };
    response: { success: boolean };
  };
  TRIGGER_CLUSTER: {
    request: Record<string, never>;
    response: { clusterCount: number };
  };
};

export type MessageType = keyof MessageMap;

export interface TypedMessage<T extends MessageType> {
  type: T;
  payload: MessageMap[T]['request'];
  target?: 'background' | 'offscreen';
}
