import React from 'react';
import { motion } from 'framer-motion';

export function Tabs({
  tabs = [],
  activeTab,
  onChange,
  layoutId = 'ui-tabs-indicator',
  size = 'md', // 'sm' | 'md'
  variant = 'pill', // 'pill' | 'line'
  className = ''
}) {
  if (variant === 'line') {
    return (
      <div className={`flex items-center gap-6 border-b border-zinc-200/80 ${className}`} role="tablist">
        {tabs.map((tab) => {
          const isSelected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onChange(tab.id)}
              className={`relative pb-3 text-xs md:text-sm font-medium transition-colors cursor-pointer border-0 bg-transparent flex items-center gap-2 ${
                isSelected ? 'text-zinc-900 font-semibold' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              {tab.icon && <tab.icon size={15} strokeWidth={isSelected ? 2 : 1.8} />}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                  {tab.count}
                </span>
              )}
              {isSelected && (
                <motion.div
                  layoutId={layoutId}
                  className="absolute bottom-0 inset-x-0 h-0.5 bg-zinc-900"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  // Pill variant
  return (
    <div
      role="tablist"
      className={`inline-flex items-center bg-zinc-100/80 p-1 rounded-full border border-zinc-200/60 select-none ${className}`}
    >
      {tabs.map((tab) => {
        const isSelected = tab.id === activeTab;
        const Icon = tab.icon;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(tab.id)}
            className={`relative z-10 border-0 bg-transparent flex items-center justify-center gap-1.5 rounded-full cursor-pointer transition-colors duration-140 whitespace-nowrap ${
              size === 'sm' ? 'px-3 py-1 text-xs' : 'px-3.5 py-1.5 text-xs'
            } ${
              isSelected
                ? 'font-semibold text-zinc-900'
                : 'font-medium text-zinc-500 hover:text-zinc-900'
            }`}
          >
            {isSelected && (
              <motion.div
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                className="absolute inset-0 rounded-full bg-white shadow-2xs -z-10 border border-zinc-200/50"
              />
            )}
            {Icon && <Icon size={size === 'sm' ? 13 : 14} strokeWidth={isSelected ? 2 : 1.8} />}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`text-[10px] font-bold tabular-nums px-1.5 py-0.2 rounded-full ${
                  isSelected ? 'bg-zinc-900 text-white' : 'bg-zinc-200 text-zinc-700'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
