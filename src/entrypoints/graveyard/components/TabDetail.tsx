import React, { useMemo } from 'react';
import type { ArchivedTab } from '../../../shared/types';
import { formatRelativeDate, formatAbsoluteDate } from '../../../utils/time';
import { extractDomain } from '../../../utils/domain';
import { decompress } from '../../../utils/compression';
import { useGraveyard } from '../GraveyardContext';
import { ClusterPill } from './ClusterBadge';

interface TabDetailProps {
  tab: ArchivedTab;
  onClose: () => void;
}

export default function TabDetail({ tab, onClose }: TabDetailProps) {
  const { clusters, restoreTab, deleteTab } = useGraveyard();

  const cluster = useMemo(
    () => clusters.find(c => c.id === tab.clusterId),
    [clusters, tab.clusterId],
  );

  const snapshotPreview = useMemo(() => {
    if (!tab.snapshot) return '';
    try {
      const full = decompress(tab.snapshot);
      return full.slice(0, 2000);
    } catch {
      return '';
    }
  }, [tab.snapshot]);

  return (
    <aside className="tab-detail">
      <div className="tab-detail-header">
        <h2 className="tab-detail-title">Tab Details</h2>
        <button className="tab-detail-close" onClick={onClose} aria-label="Close">×</button>
      </div>

      <div className="tab-detail-body">
        <div className="tab-detail-favicon-row">
          {tab.favicon && (
            <img
              className="tab-detail-favicon"
              src={tab.favicon}
              alt=""
              onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
            />
          )}
          <div>
            <h3 className="tab-detail-page-title">{tab.title}</h3>
            <a
              className="tab-detail-url"
              href={tab.url}
              target="_blank"
              rel="noopener noreferrer"
              title={tab.url}
            >
              {extractDomain(tab.url)}
            </a>
          </div>
        </div>

        <div className="tab-detail-meta">
          <MetaRow label="Archived" value={formatAbsoluteDate(tab.archivedAt)} />
          <MetaRow label="Last visited" value={formatRelativeDate(tab.lastVisitedAt)} />
          {tab.restoredAt && (
            <MetaRow label="Restored" value={formatRelativeDate(tab.restoredAt)} />
          )}
          {cluster && (
            <div className="meta-row">
              <span className="meta-label">Cluster</span>
              <ClusterPill label={cluster.label} id={cluster.id} />
            </div>
          )}
        </div>

        {snapshotPreview && (
          <div className="tab-detail-snapshot">
            <p className="snapshot-label">Page snapshot</p>
            <p className="snapshot-text">{snapshotPreview}</p>
          </div>
        )}

        <div className="tab-detail-actions">
          <button
            className="detail-btn detail-btn--restore"
            onClick={() => restoreTab(tab.id)}
          >
            ↩ Restore Tab
          </button>
          <button
            className="detail-btn detail-btn--delete"
            onClick={() => { deleteTab(tab.id); }}
          >
            Delete Forever
          </button>
        </div>
      </div>
    </aside>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="meta-row">
      <span className="meta-label">{label}</span>
      <span className="meta-value">{value}</span>
    </div>
  );
}
