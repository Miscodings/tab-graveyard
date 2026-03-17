import React from 'react';

interface ClusterBadgeProps {
  label: string;
  id: string;
  small?: boolean;
}

const CLUSTER_COLORS = [
  ['#7c3aed', '#4c1d95'],
  ['#0891b2', '#164e63'],
  ['#059669', '#064e3b'],
  ['#d97706', '#78350f'],
  ['#db2777', '#831843'],
  ['#7c3aed', '#3b0764'],
  ['#0284c7', '#0c4a6e'],
  ['#16a34a', '#14532d'],
  ['#b45309', '#451a03'],
  ['#be185d', '#500724'],
];

function getClusterColor(id: string): [string, string] {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return CLUSTER_COLORS[hash % CLUSTER_COLORS.length];
}

export default function ClusterBadge({ label, id, small }: ClusterBadgeProps) {
  const [light, dark] = getClusterColor(id);
  const initials = label
    .split(' ')
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <span
      className={`cluster-badge ${small ? 'cluster-badge--small' : ''}`}
      style={{
        background: `linear-gradient(135deg, ${light}33, ${dark}66)`,
        border: `1px solid ${light}55`,
        color: light,
      }}
      title={label}
    >
      {initials || '?'}
    </span>
  );
}

export function ClusterPill({ label, id }: { label: string; id: string }) {
  const [light] = getClusterColor(id);
  return (
    <span
      className="cluster-pill"
      style={{ background: `${light}22`, color: light, borderColor: `${light}44` }}
    >
      {label}
    </span>
  );
}
