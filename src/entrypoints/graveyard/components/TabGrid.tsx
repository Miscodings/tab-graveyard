import React from 'react';
import type { ArchivedTab } from '../../../shared/types';
import TabCard from './TabCard';

interface TabGridProps {
  tabs: ArchivedTab[];
  selectedTabId?: string;
  onTabSelect: (tab: ArchivedTab) => void;
}

export default function TabGrid({ tabs, selectedTabId, onTabSelect }: TabGridProps) {
  return (
    <div className="tab-grid">
      {tabs.map((tab, index) => (
        <TabCard
          key={tab.id}
          tab={tab}
          selected={tab.id === selectedTabId}
          animationDelay={Math.min(index * 30, 600)}
          onClick={() => onTabSelect(tab)}
        />
      ))}
    </div>
  );
}
