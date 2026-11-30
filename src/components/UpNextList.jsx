import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { StatusBadge } from './StatusBadge.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';

export function UpNextList({ onSelectContract }) {
  const { filteredContracts } = useRadar();
  const { format } = useCurrency();
  const isReduced = prefersReducedMotion();

  // Find next 4 upcoming active contracts sorted by days_until_notice ascending (>= 0)
  const upNextContracts = filteredContracts
    .filter(c => c.status === 'Active' && c.days_until_notice >= 0)
    .sort((a, b) => a.days_until_notice - b.days_until_notice)
    .slice(0, 4);

  return (
    <div className="vesper-upnext-card">
      <div className="upnext-header">
        <h2 className="title-subcard" style={{ margin: 0, color: 'var(--ink)' }}>Up next</h2>
        <p className="small-text" style={{ margin: '2px 0 0 0', color: 'var(--ink-3)' }}>
          Next notice deadlines approaching
        </p>
      </div>

      {upNextContracts.length === 0 ? (
        <div className="upnext-empty">
          No upcoming deadlines in this window.
        </div>
      ) : (
        <div className="upnext-list">
          {upNextContracts.map((contract, index) => {
            const days = contract.days_until_notice;
            const daysText = days === 0 ? 'today' : days === 1 ? 'in 1 day' : `in ${days} days`;
            const annualVal = Math.round(contract.annualized_value || 0).toLocaleString();
            const initial = (contract.vendor_name || 'V')[0].toUpperCase();
            const isMostCritical = index === 0 && contract.urgency_tier === 'Critical';

            return (
              <motion.div
                key={contract.id}
                onClick={() => onSelectContract?.(contract.id)}
                whileHover={isReduced ? {} : { backgroundColor: 'var(--surface-2)' }}
                whileTap={isReduced ? {} : { scale: 0.98 }}
                transition={spring.snappy}
                className={`upnext-item-row ${isMostCritical ? 'critical-edge' : ''}`}
              >
                {/* 3px Critical Bar for most critical row */}
                {isMostCritical && <div className="critical-edge-bar" />}

                {/* Left: Avatar & Info */}
                <div className="upnext-item-left">
                  <div className="upnext-avatar">
                    {initial}
                  </div>

                  <div className="upnext-info">
                    <div className="upnext-vendor-name">{contract.vendor_name}</div>
                    <div className="upnext-meta-line tabular">
                      {daysText} &middot; {format(contract.annualized_value || 0)}/yr
                    </div>
                  </div>
                </div>

                {/* Right: Status Badge & Chevron */}
                <div className="upnext-item-right">
                  <StatusBadge
                    status={contract.urgency_tier?.toLowerCase() || 'safe'}
                    customLabel={contract.urgency_tier}
                  />
                  <div className="upnext-chevron-wrap">
                    <ChevronRight size={15} strokeWidth={1.8} color="var(--ink-3)" />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
