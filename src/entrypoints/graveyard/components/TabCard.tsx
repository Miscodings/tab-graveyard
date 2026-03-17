import React, { useCallback } from 'react';
import type { ArchivedTab } from '../../../shared/types';
import { formatRelativeDate } from '../../../utils/time';
import { extractDomain } from '../../../utils/domain';
import { useGraveyard } from '../GraveyardContext';

interface TabCardProps {
  tab: ArchivedTab;
  selected: boolean;
  animationDelay: number;
  onClick: () => void;
}

export default function TabCard({ tab, selected, animationDelay, onClick }: TabCardProps) {
  const { restoreTab, deleteTab } = useGraveyard();

  const handleRestore = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      await restoreTab(tab.id);
    },
    [restoreTab, tab.id],
  );

  const handleDelete = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      await deleteTab(tab.id);
    },
    [deleteTab, tab.id],
  );

  const isRestored = !!tab.restoredAt;

  return (
    <article
      className={`tab-card ${selected ? 'tab-card--selected' : ''} ${isRestored ? 'tab-card--restored' : ''}`}
      style={{ animationDelay: `${animationDelay}ms` }}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && onClick()}
    >
      <div className="tab-card-header">
        {tab.favicon ? (
          <img
            className="tab-favicon"
            src={tab.favicon}
            alt=""
            onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
          />
        ) : (
          <span className="tab-favicon-placeholder">🌐</span>
        )}
        <span className="tab-age">{formatRelativeDate(tab.archivedAt)}</span>
        {isRestored && <span className="tab-restored-badge">↩ Restored</span>}
      </div>

      <h3 className="tab-title" title={tab.title}>{tab.title}</h3>
      <p className="tab-domain">{extractDomain(tab.url)}</p>

      <div className="tab-card-actions">
        <button className="tab-action-btn tab-action-btn--restore" onClick={handleRestore}>
          Restore
        </button>
        <button className="tab-action-btn tab-action-btn--delete" onClick={handleDelete}>
          Delete
        </button>
      </div>
    </article>
  );
}
