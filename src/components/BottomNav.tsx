import React from 'react';
import { Map, AlertCircle, Package, Activity, Globe } from 'lucide-react';
import { TabType } from '../context/AppContext';

interface BottomNavProps {
  currentTab: TabType;
  onChange: (tab: TabType) => void;
}

export function BottomNav({ currentTab, onChange }: BottomNavProps) {
  const tabs = [
    { id: 'map', label: 'Map', icon: Map },
    { id: 'sos', label: 'SOS', icon: AlertCircle },
    { id: 'food', label: 'Supply', icon: Package },
    { id: 'heatmap', label: 'Heatmap', icon: Activity },
    { id: 'globe', label: 'Globe', icon: Globe },
  ] as const;

  return (
    <nav className="h-20 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex justify-center items-center gap-6 sm:gap-12 px-2 z-50 relative transition-colors duration-300">
      {tabs.map(({ id, label, icon: Icon }) => (
        <div
          key={id}
          onClick={() => onChange(id)}
          className={`flex flex-col items-center gap-1 cursor-pointer transition-opacity relative ${
            currentTab === id ? 'opacity-100' : 'opacity-40 hover:opacity-100'
          }`}
        >
          {currentTab === id && <div className="m3-indicator dark:bg-blue-900"></div>}
          <div className={`z-10 ${currentTab === id ? 'text-blue-700 dark:text-blue-300' : 'text-slate-900 dark:text-slate-300'}`}>
            <Icon size={24} />
          </div>
          <span className={`text-xs ${currentTab === id ? 'font-bold text-blue-700 dark:text-blue-300' : 'font-medium text-slate-900 dark:text-slate-300'}`}>
            {label}
          </span>
        </div>
      ))}
    </nav>
  );
}
