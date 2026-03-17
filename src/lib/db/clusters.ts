import { getDb } from './client';
import { STORE_CLUSTERS } from '../../shared/constants';
import type { Cluster } from '../../shared/types';

export async function upsertCluster(cluster: Cluster): Promise<void> {
  const db = await getDb();
  await db.put(STORE_CLUSTERS, cluster);
}

export async function getAllClusters(): Promise<Cluster[]> {
  const db = await getDb();
  return db.getAll(STORE_CLUSTERS);
}

export async function getClusterById(id: string): Promise<Cluster | undefined> {
  const db = await getDb();
  return db.get(STORE_CLUSTERS, id);
}

export async function deleteCluster(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_CLUSTERS, id);
}

export async function clearAllClusters(): Promise<void> {
  const db = await getDb();
  await db.clear(STORE_CLUSTERS);
}
