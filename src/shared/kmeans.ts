import { cosineSimilarity } from './cosine';
import { KMEANS_MAX_ITER, STOP_WORDS } from './constants';
import type { ArchivedTab } from './types';

export interface ClusterAssignment {
  tabId: string;
  clusterId: number; // index into centroids array
}

/** L2-normalize a vector in place, returns the vector. */
function normalize(v: number[]): number[] {
  let norm = 0;
  for (const x of v) norm += x * x;
  norm = Math.sqrt(norm);
  if (norm === 0) return v;
  for (let i = 0; i < v.length; i++) v[i] /= norm;
  return v;
}

/** Cosine distance = 1 - cosine_similarity (range [0, 2]). */
function cosineDistance(a: number[], b: number[]): number {
  return 1 - cosineSimilarity(a, b);
}

/** K-means++ initialization: pick centroids with probability proportional to distance. */
function initCentroids(points: number[][], k: number): number[][] {
  const n = points.length;
  const chosen: number[][] = [];

  // Pick first centroid randomly
  const firstIdx = Math.floor(Math.random() * n);
  chosen.push([...points[firstIdx]]);

  for (let c = 1; c < k; c++) {
    // Compute min distance from each point to nearest chosen centroid
    const distances = points.map(p => {
      let minDist = Infinity;
      for (const centroid of chosen) {
        const d = cosineDistance(p, centroid);
        if (d < minDist) minDist = d;
      }
      return minDist;
    });

    // Weighted random selection
    const totalDist = distances.reduce((s, d) => s + d, 0);
    let rand = Math.random() * totalDist;
    let selectedIdx = n - 1;
    for (let i = 0; i < n; i++) {
      rand -= distances[i];
      if (rand <= 0) { selectedIdx = i; break; }
    }
    chosen.push([...points[selectedIdx]]);
  }

  return chosen;
}

/** Run k-means clustering with cosine distance. Returns assignments array. */
export function clusterEmbeddings(
  tabs: ArchivedTab[],
  k: number,
): ClusterAssignment[] {
  const validTabs = tabs.filter(t => t.embedding && t.embedding.length > 0);
  if (validTabs.length === 0) return [];

  const actualK = Math.min(k, validTabs.length);
  const points = validTabs.map(t => [...t.embedding]);

  let centroids = initCentroids(points, actualK);
  let assignments = new Array<number>(points.length).fill(0);

  for (let iter = 0; iter < KMEANS_MAX_ITER; iter++) {
    let changed = false;

    // Assignment step
    for (let i = 0; i < points.length; i++) {
      let bestCluster = 0;
      let bestDist = Infinity;
      for (let c = 0; c < actualK; c++) {
        const dist = cosineDistance(points[i], centroids[c]);
        if (dist < bestDist) {
          bestDist = dist;
          bestCluster = c;
        }
      }
      if (assignments[i] !== bestCluster) {
        assignments[i] = bestCluster;
        changed = true;
      }
    }

    if (!changed) break;

    // Update step: recompute centroids as mean of assigned points, then re-normalize
    const dim = points[0].length;
    const newCentroids = Array.from({ length: actualK }, () => new Array<number>(dim).fill(0));
    const counts = new Array<number>(actualK).fill(0);

    for (let i = 0; i < points.length; i++) {
      const c = assignments[i];
      counts[c]++;
      for (let d = 0; d < dim; d++) {
        newCentroids[c][d] += points[i][d];
      }
    }

    for (let c = 0; c < actualK; c++) {
      if (counts[c] > 0) {
        for (let d = 0; d < dim; d++) newCentroids[c][d] /= counts[c];
        normalize(newCentroids[c]);
        centroids[c] = newCentroids[c];
      }
      // If a cluster is empty, reinitialize its centroid to a random point
      else {
        const randIdx = Math.floor(Math.random() * points.length);
        centroids[c] = [...points[randIdx]];
      }
    }
  }

  return validTabs.map((tab, i) => ({
    tabId: tab.id,
    clusterId: assignments[i],
  }));
}

/** Determine optimal k using a simple heuristic: sqrt(n/2), clamped to [2, maxK]. */
export function getOptimalK(n: number, maxK: number): number {
  if (n <= 2) return 1;
  return Math.max(2, Math.min(maxK, Math.round(Math.sqrt(n / 2))));
}

/** Auto-label a cluster from tab titles using most common non-stop-word bigrams/words. */
export function generateClusterLabel(titles: string[]): string {
  const wordFreq = new Map<string, number>();

  for (const title of titles) {
    const words = title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !STOP_WORDS.has(w));

    for (const word of words) {
      wordFreq.set(word, (wordFreq.get(word) ?? 0) + 1);
    }
  }

  if (wordFreq.size === 0) return 'General';

  // Pick top 2 most frequent words
  const sorted = [...wordFreq.entries()].sort((a, b) => b[1] - a[1]);
  const topWords = sorted.slice(0, 2).map(([w]) => capitalize(w));

  return topWords.join(' ');
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
