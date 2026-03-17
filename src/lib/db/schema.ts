import type { DBSchema } from 'idb';
import type { ArchivedTab, Cluster } from '../../shared/types';

export interface TabGraveyardSchema extends DBSchema {
  archivedTabs: {
    key: string;
    value: ArchivedTab;
    indexes: {
      byCluster: string;
      byArchivedAt: number;
      byUrl: string;
    };
  };
  clusters: {
    key: string;
    value: Cluster;
  };
}
