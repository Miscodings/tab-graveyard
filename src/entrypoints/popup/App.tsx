import React, { useEffect, useState } from 'react';
import type { Stats } from '../../shared/types';
import { formatRelativeDate } from '../../utils/time';

export default function App() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [archiveMsg, setArchiveMsg] = useState('');

  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_STATS', payload: {} }, res => {
      if (!chrome.runtime.lastError && res) setStats(res);
    });
  }, []);

  const openGraveyard = () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('graveyard.html') });
    window.close();
  };

  const openOptions = () => {
    chrome.runtime.openOptionsPage();
  };

  const archiveNow = async () => {
    setArchiving(true);
    setArchiveMsg('');
    chrome.runtime.sendMessage({ type: 'ARCHIVE_NOW', payload: {} }, res => {
      setArchiving(false);
      if (chrome.runtime.lastError) {
        setArchiveMsg('Error archiving tabs');
      } else {
        setArchiveMsg(res?.archived === 0 ? 'No stale tabs found' : `Archived ${res.archived} tab${res.archived !== 1 ? 's' : ''}`);
        // Refresh stats
        chrome.runtime.sendMessage({ type: 'GET_STATS', payload: {} }, s => {
          if (!chrome.runtime.lastError && s) setStats(s);
        });
      }
    });
  };

  return (
    <div className="popup">
      <header className="popup-header">
        <span className="logo">🦴</span>
        <div>
          <h1 className="popup-title">Tab Graveyard</h1>
          <p className="popup-subtitle">Archive • Forget • Restore</p>
        </div>
      </header>

      <div className="stats-grid">
        <StatCard
          value={stats?.totalArchived ?? '—'}
          label="Archived"
          glow="purple"
        />
        <StatCard
          value={stats?.clusterCount ?? '—'}
          label="Clusters"
          glow="mint"
        />
        <StatCard
          value={stats?.archivedThisWeek ?? '—'}
          label="This Week"
          glow="purple"
        />
        <StatCard
          value={stats?.restoredThisWeek ?? '—'}
          label="Restored"
          glow="mint"
        />
      </div>

      {stats?.oldestArchivedAt && stats.totalArchived > 0 && (
        <p className="oldest-tab">
          Oldest archived {formatRelativeDate(stats.oldestArchivedAt)}
        </p>
      )}

      <div className="actions">
        <button className="btn btn-primary" onClick={openGraveyard}>
          Open Graveyard
        </button>
        <button className="btn btn-secondary" onClick={archiveNow} disabled={archiving}>
          {archiving ? 'Archiving…' : 'Archive Stale Tabs'}
        </button>
      </div>

      {archiveMsg && <p className="archive-msg">{archiveMsg}</p>}

      <footer className="popup-footer">
        <button className="link-btn" onClick={openOptions}>Settings</button>
      </footer>
    </div>
  );
}

function StatCard({ value, label, glow }: { value: number | string; label: string; glow: 'purple' | 'mint' }) {
  return (
    <div className={`stat-card stat-card--${glow}`}>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}
