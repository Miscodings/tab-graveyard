import React, { useMemo, useState, useCallback } from 'react';
import { GraveyardProvider, useGraveyard } from './GraveyardContext';
import Sidebar from './components/Sidebar';
import TabGrid from './components/TabGrid';
import TabDetail from './components/TabDetail';
import SearchBar from './components/SearchBar';
import type { ArchivedTab } from '../../shared/types';

export default function App() {
  return (
    <GraveyardProvider>
      <GraveyardApp />
    </GraveyardProvider>
  );
}

function GraveyardApp() {
  const { tabs, clusters, loading } = useGraveyard();
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTab, setSelectedTab] = useState<ArchivedTab | null>(null);

  const filteredTabs = useMemo(() => {
    let result = tabs;

    if (selectedClusterId === '__unclustered__') {
      result = result.filter(t => !t.clusterId);
    } else if (selectedClusterId) {
      result = result.filter(t => t.clusterId === selectedClusterId);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        t =>
          t.title.toLowerCase().includes(q) ||
          t.url.toLowerCase().includes(q),
      );
    }

    return result;
  }, [tabs, selectedClusterId, searchQuery]);

  const handleTabSelect = useCallback((tab: ArchivedTab) => {
    setSelectedTab(t => (t?.id === tab.id ? null : tab));
  }, []);

  const handleDetailClose = useCallback(() => setSelectedTab(null), []);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-ghost">👻</div>
        <p>Summoning your tabs…</p>
      </div>
    );
  }

  return (
    <div className={`graveyard-layout ${selectedTab ? 'has-detail' : ''}`}>
      <header className="graveyard-header">
        <div className="header-left">
          <span className="header-logo">🦴</span>
          <div>
            <h1 className="header-title">Tab Graveyard</h1>
            <p className="header-count">
              {tabs.length} {tabs.length === 1 ? 'spirit' : 'spirits'} at rest
            </p>
          </div>
        </div>
        <SearchBar value={searchQuery} onChange={setSearchQuery} />
        <div className="header-actions">
          <button
            className="header-btn"
            onClick={() => chrome.runtime.openOptionsPage()}
            title="Settings"
          >
            ⚙
          </button>
        </div>
      </header>

      <div className="graveyard-body">
        <Sidebar
          clusters={clusters}
          tabs={tabs}
          selectedClusterId={selectedClusterId}
          onSelect={setSelectedClusterId}
        />

        <main className="graveyard-main">
          {filteredTabs.length === 0 ? (
            <EmptyState searchQuery={searchQuery} />
          ) : (
            <TabGrid
              tabs={filteredTabs}
              selectedTabId={selectedTab?.id}
              onTabSelect={handleTabSelect}
            />
          )}
        </main>

        {selectedTab && (
          <TabDetail tab={selectedTab} onClose={handleDetailClose} />
        )}
      </div>
    </div>
  );
}

function EmptyState({ searchQuery }: { searchQuery: string }) {
  return (
    <div className="empty-state">
      <div className="empty-ghost">👻</div>
      {searchQuery ? (
        <>
          <h3>No spirits match your search</h3>
          <p>Try a different query or browse by cluster</p>
        </>
      ) : (
        <>
          <h3>The graveyard is quiet</h3>
          <p>Stale tabs will be archived here automatically</p>
        </>
      )}
    </div>
  );
}
