/**
 * Compute cosine similarity between two equal-length vectors.
 * Assumes vectors from all-MiniLM-L6-v2 are already L2-normalized,
 * so this reduces to a dot product.
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return dot / denom;
}

export interface SimilarityMatch {
  id: string;
  score: number;
}

/**
 * Find the best-matching archived tab by cosine similarity.
 * Returns null if no match exceeds the threshold.
 */
export function findBestMatch(
  query: number[],
  candidates: { id: string; embedding: number[] }[],
  threshold: number,
): SimilarityMatch | null {
  let best: SimilarityMatch | null = null;

  for (const candidate of candidates) {
    const score = cosineSimilarity(query, candidate.embedding);
    if (score >= threshold && (best === null || score > best.score)) {
      best = { id: candidate.id, score };
    }
  }

  return best;
}
