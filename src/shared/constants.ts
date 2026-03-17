import type { Settings } from './types';

export const DB_NAME = 'TabGraveyard';
export const DB_VERSION = 1;
export const STORE_TABS = 'archivedTabs';
export const STORE_CLUSTERS = 'clusters';

export const ALARM_STALE_CHECK = 'tab-graveyard:staleness-check';
export const ALARM_WEEKLY_DIGEST = 'tab-graveyard:weekly-digest';

export const OFFSCREEN_URL = 'offscreen.html';

export const EMBEDDING_DIM = 384;
export const KMEANS_MAX_ITER = 50;
export const GHOST_BANNER_TIMEOUT_MS = 12_000;
export const GHOST_CONTENT_SNIPPET_LENGTH = 500;
export const SNAPSHOT_EMBED_LIMIT = 2000;

export const DEFAULT_SETTINGS: Settings = {
  staleDays: 14,
  ghostThreshold: 0.82,
  maxClusters: 10,
  weeklyDigest: true,
  autoArchive: true,
  excludedDomains: [
    'mail.google.com',
    'calendar.google.com',
    'docs.google.com',
    'notion.so',
    'figma.com',
  ],
};

export const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
  'of', 'with', 'by', 'from', 'is', 'was', 'are', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
  'could', 'should', 'may', 'might', 'can', 'this', 'that', 'these',
  'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'what', 'which',
  'who', 'when', 'where', 'why', 'how', 'all', 'each', 'both', 'few',
  'more', 'most', 'other', 'some', 'such', 'no', 'not', 'only', 'same',
  'so', 'than', 'too', 'very', 'just', 'as', 'up', 'out', 'about',
  'into', 'through', 'during', 'before', 'after', 'above', 'below',
]);
