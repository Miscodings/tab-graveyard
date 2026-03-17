import React from 'react';
import type { ArchivedTab, Cluster } from '../../../shared/types';
import ClusterBadge from './ClusterBadge';

interface SidebarProps {
  clusters: Cluster[];
  tabs: ArchivedTab[];
  selectedClusterId: string | null;
  onSelect: (id: string | null) => void;
}

export default function Sidebar({ clusters, tabs, selectedClusterId, onSelect }: SidebarProps) {
  const unclusteredCount = tabs.filter(t => !t.clusterId).length;

  return (
    <aside className="sidebar">
      <p className="sidebar-heading">Clusters</p>

      <SidebarItem
        label="All spirits"
        count={tabs.length}
        icon="💀"
        selected={selectedClusterId === null}
        onClick={() => onSelect(null)}
      />

      {clusters.map(cluster => (
        <SidebarItem
          key={cluster.id}
          label={cluster.label}
          count={cluster.tabIds.length}
          icon={<ClusterBadge label={cluster.label} id={cluster.id} />}
          selected={selectedClusterId === cluster.id}
          onClick={() => onSelect(cluster.id)}
        />
      ))}

      {unclusteredCount > 0 && (
        <SidebarItem
          label="Unclustered"
          count={unclusteredCount}
          icon="🌫"
          selected={selectedClusterId === '__unclustered__'}
          onClick={() => onSelect('__unclustered__')}
        />
      )}
    </aside>
  );
}

function SidebarItem({
  label,
  count,
  icon,
  selected,
  onClick,
}: {
  label: string;
  count: number;
  icon: React.ReactNode;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={`sidebar-item ${selected ? 'sidebar-item--active' : ''}`}
      onClick={onClick}
    >
      <span className="sidebar-item-icon">{icon}</span>
      <span className="sidebar-item-label">{label}</span>
      <span className="sidebar-item-count">{count}</span>
    </button>
  );
}
