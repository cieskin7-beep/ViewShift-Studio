import React from 'react';
import { TabConfig, TabType } from '../types';
import { Box, Camera, Smile, Layout, User } from 'lucide-react';

interface TabSelectorProps {
  tabs: TabConfig[];
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export const TabSelector: React.FC<TabSelectorProps> = ({ tabs, activeTab, onTabChange }) => {
  const getIcon = (type: TabType) => {
    switch (type) {
      case TabType.VIEWS: return <Box size={18} />;
      case TabType.ANGLES: return <Camera size={18} />;
      case TabType.EXPRESSIONS: return <Smile size={18} />;
      case TabType.POSES: return <User size={18} />;
      case TabType.ASPECT_RATIOS: return <Layout size={18} />;
    }
  };

  return (
    <div className="flex flex-wrap justify-center gap-2 mb-8">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`
              flex items-center gap-2 px-6 py-3 rounded-full font-medium transition-all duration-200 border
              ${isActive 
                ? 'bg-blue-500 border-blue-500 text-white shadow-lg shadow-blue-500/25 transform scale-105' 
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-750 hover:text-slate-200 hover:border-slate-600'}
            `}
          >
            {getIcon(tab.id)}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
};