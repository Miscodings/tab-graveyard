import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { getAllTabs } from '../../lib/db/tabs';
import { getAllClusters } from '../../lib/db/clusters';
import type { ArchivedTab, Cluster } from '../../shared/types';

interface GraveyardState {
  tabs: ArchivedTab[];
  clusters: Cluster[];
  loading: boolean;
  refetch: () => Promise<void>;
  restoreTab: (id: string) => Promise<void>;
  deleteTab: (id: string) => Promise<void>;
}

const GraveyardContext = createContext<GraveyardState | null>(null);

export function GraveyardProvider({ children }: { children: React.ReactNode }) {
  const [tabs, setTabs] = useState<ArchivedTab[]>([]);
  const [clusters, setClusters] = useState<Cluster[]>([]);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    const [fetchedTabs, fetchedClusters] = await Promise.all([
      getAllTabs(),
      getAllClusters(),
    ]);
    // Sort newest first
    fetchedTabs.sort((a, b) => b.archivedAt - a.archivedAt);
    setTabs(fetchedTabs);
    setClusters(fetchedClusters);
  }, []);

  useEffect(() => {
    setLoading(true);
    refetch().finally(() => setLoading(false));
  }, [refetch]);

  const restoreTab = useCallback(
    async (id: string) => {
      await new Promise<void>((resolve, reject) => {
        chrome.runtime.sendMessage(
          { type: 'RESTORE_TAB', payload: { archivedTabId: id } },
          res => {
            if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
            else resolve();
          },
        );
      });
      await refetch();
    },
    [refetch],
  );

  const deleteTab = useCallback(
    async (id: string) => {
      await new Promise<void>((resolve, reject) => {
        chrome.runtime.sendMessage(
          { type: 'DELETE_TAB', payload: { archivedTabId: id } },
          res => {
            if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
            else resolve();
          },
        );
      });
      setTabs(prev => prev.filter(t => t.id !== id));
    },
    [],
  );

  return (
    <GraveyardContext.Provider value={{ tabs, clusters, loading, refetch, restoreTab, deleteTab }}>
      {children}
    </GraveyardContext.Provider>
  );
}

export function useGraveyard() {
  const ctx = useContext(GraveyardContext);
  if (!ctx) throw new Error('useGraveyard must be used within GraveyardProvider');
  return ctx;
}
