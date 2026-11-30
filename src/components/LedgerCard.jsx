import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  ChevronRight,
  Check,
  X
} from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { StatusBadge } from './StatusBadge.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { parseUTCDate } from '../engine/dateUtils.js';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDateShort(dateStr) {
  const d = parseUTCDate(dateStr);
  if (!d) return '';
  return `${d.getUTCDate()} ${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function LedgerCard({
  onSelectContract,
  onResolveContract,
  selectedContractId = null,
  selectedWeek,
  onClearWeek,
  isFullView = false,
  selectedIds = [],
  onToggleSelect,
  onSelectAll
}) {
  const { filteredContracts = [], filters, setFilters } = useRadar();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTierTab, setActiveTierTab] = useState('All');

  const isReduced = prefersReducedMotion();
  const { format } = useCurrency();

  // Filtered dataset
  const displayContracts = useMemo(() => {
    let list = filteredContracts;

    // Filter by week if selected from Calendar
    if (selectedWeek) {
      if (selectedWeek === 'past') {
        list = list.filter(c => c.status === 'Active' && c.days_until_notice < 0);
      } else {
        list = list.filter(
          c => c.status === 'Active' &&
               c.days_until_notice >= selectedWeek.minDay &&
               c.days_until_notice <= selectedWeek.maxDay
        );
      }
    }

    // Filter by active Tier tab
    if (activeTierTab !== 'All') {
      list = list.filter(c => c.urgency_tier === activeTierTab);
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        c => c.vendor_name?.toLowerCase().includes(q) ||
             c.contract_name?.toLowerCase().includes(q) ||
             c.owner_name?.toLowerCase().includes(q) ||
             c.category?.toLowerCase().includes(q)
      );
    }

    return list;
  }, [filteredContracts, selectedWeek, activeTierTab, searchQuery]);

  // Tab counts
  const tabCounts = useMemo(() => {
    return {
      All: filteredContracts.length,
      Critical: filteredContracts.filter(c => c.urgency_tier === 'Critical').length,
      'Action Window': filteredContracts.filter(c => c.urgency_tier === 'Action Window').length,
      Safe: filteredContracts.filter(c => c.urgency_tier === 'Safe').length,
      Missed: filteredContracts.filter(c => c.urgency_tier === 'Missed').length
    };
  }, [filteredContracts]);

  const tabs = [
    { key: 'All', label: 'All' },
    { key: 'Critical', label: 'Critical' },
    { key: 'Action Window', label: 'Action window' },
    { key: 'Safe', label: 'Safe' },
    { key: 'Missed', label: 'Missed' }
  ];

  const disableLayoutAnimation = displayContracts.length > 40 || isReduced;

  return (
    <div className="vesper-ledger-card">
      {/* Header Row */}
      <div className="ledger-card-header">
        <div className="ledger-header-left">
          <h2 className="title-section" style={{ margin: 0, color: 'var(--ink)' }}>Contracts</h2>
          <span className="ledger-count-badge tabular">
            {displayContracts.length}
          </span>

          {/* Active Week Filter Tag */}
          {selectedWeek && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="ledger-active-filter-pill"
            >
              <span>
                {selectedWeek === 'past' ? 'Past Deadline' : `Week ${selectedWeek.weekNum} (${selectedWeek.label})`}
              </span>
              <button
                type="button"
                onClick={onClearWeek}
                aria-label="Clear week filter"
                className="filter-pill-clear"
              >
                <X size={13} strokeWidth={2} />
              </button>
            </motion.div>
          )}

          {/* Active Owner Filter Tag */}
          {filters?.owner && filters.owner !== 'all' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="ledger-active-filter-pill"
            >
              <span>Owner: {filters.owner}</span>
              <button
                type="button"
                onClick={() => setFilters({ ...filters, owner: 'all' })}
                aria-label="Clear owner filter"
                className="filter-pill-clear"
              >
                <X size={13} strokeWidth={2} />
              </button>
            </motion.div>
          )}
        </div>

        {/* Search Well */}
        <div className="ledger-header-right">
          <div className="ledger-search-well">
            <Search size={14} strokeWidth={1.5} color="var(--ink-3)" />
            <input
              type="text"
              placeholder="Search contracts…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Tier Tabs (Clean segmented control) */}
      <div className="ledger-tier-tabs" role="tablist">
        {tabs.map((tab) => {
          const isActive = activeTierTab === tab.key;
          const count = tabCounts[tab.key] || 0;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTierTab(tab.key)}
              className={`ledger-tab-btn ${isActive ? 'active' : ''}`}
            >
              <span>{tab.label}</span>
              <span className="tab-count tabular">{count}</span>
              {isActive && (
                <motion.div
                  layoutId="ledger-tab-chip"
                  className="ledger-tab-chip"
                  transition={spring.snappy}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Desktop Table Header (Sentence case, clean typography) */}
      <div className="ledger-table-head">
        <div className="head-col head-vendor">Vendor & contract</div>
        <div className="head-col head-notice">Last day to act</div>
        <div className="head-col head-badge">Days left</div>
        <div className="head-col head-owner">Owner</div>
        <div className="head-col head-val">Annual value</div>
        <div className="head-col head-action">Action</div>
      </div>

      {/* Ledger Rows */}
      {displayContracts.length === 0 ? (
        <div className="ledger-empty-state">
          <div className="empty-title">No contracts found</div>
          <p className="empty-subtitle">
            Try adjusting your search query, status filters, or selected week.
          </p>
        </div>
      ) : (
        <div className="ledger-rows-container">
          <AnimatePresence mode="popLayout" initial={false}>
            {displayContracts.map((contract, index) => {
              const isStaggered = index < 14;
              const days = contract.days_until_notice;
              const isPast = days < 0;
              const daysBadgeLabel =
                days < 0
                  ? `${Math.abs(days)}d ago`
                  : days === 0
                  ? 'Today'
                  : days === 1
                  ? '1 day'
                  : `${days} days`;

              const dropDeadFormatted = contract.drop_dead_date
                ? formatDateShort(contract.drop_dead_date)
                : '—';

              const annualVal = Math.round(contract.annualized_value || 0).toLocaleString();
              const monthlyVal = Math.round((contract.annualized_value || 0) / 12).toLocaleString();
              const initial = (contract.vendor_name || 'V')[0].toUpperCase();
              const isSelected = selectedIds.includes(contract.id);
              const isDrawerOpen = selectedContractId === contract.id;
              const isEven = index % 2 === 1;

              const tier = (contract.urgency_tier || 'safe').toLowerCase();
              const tierBorderClass =
                tier === 'critical'
                  ? 'tier-border-critical'
                  : tier === 'action window'
                  ? 'tier-border-action'
                  : tier === 'safe'
                  ? 'tier-border-safe'
                  : 'tier-border-missed';

              return (
                <motion.div
                  key={contract.id}
                  layout={!disableLayoutAnimation}
                  initial={isReduced ? false : { opacity: 0, y: isStaggered ? 6 : 0 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={spring.soft}
                  className={`ledger-row ${isEven ? 'row-even' : 'row-odd'} ${tierBorderClass} ${isDrawerOpen ? 'drawer-selected' : ''}`}
                  onClick={() => onSelectContract?.(contract.id)}
                >
                  {/* Left Selected Indicator */}
                  {isDrawerOpen && (
                    <motion.div
                      layoutId="ledger-row-selected-bar"
                      className="row-selected-bar"
                      transition={spring.snappy}
                    />
                  )}

                  {/* Desktop Layout View */}
                  <div className="desktop-row-content">
                    {/* Multi-select + Avatar + Vendor info */}
                    <div className="row-col col-vendor">
                      {isFullView && (
                        <div
                          className={`row-checkbox ${isSelected ? 'checked' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleSelect?.(contract.id);
                          }}
                        >
                          {isSelected && <Check size={12} strokeWidth={2.4} color="#FFFFFF" />}
                        </div>
                      )}

                      <div className="vendor-avatar-circle">
                        <span>{initial}</span>
                      </div>

                      <div className="vendor-info-block">
                        <div className="vendor-name-line">{contract.vendor_name}</div>
                        <div className="contract-sub-line">
                          {contract.contract_name || contract.vendor_name} &middot; {contract.category || 'SaaS'}
                        </div>
                      </div>
                    </div>

                    {/* Notice Date in Tabular Geometric Sans */}
                    <div className="row-col col-notice tabular">
                      {dropDeadFormatted}
                    </div>

                    {/* Subtle Dot Status Indicator */}
                    <div className="row-col col-badge">
                      <StatusBadge
                        status={contract.urgency_tier?.toLowerCase() || 'safe'}
                        customLabel={daysBadgeLabel}
                        isDaysBadge={true}
                        isNegative={isPast}
                      />
                    </div>

                    {/* Owner */}
                    <div className="row-col col-owner">
                      <div className="owner-mini-avatar">
                        {(contract.owner_name || 'U')[0].toUpperCase()}
                      </div>
                      <span className="owner-mini-name">{contract.owner_name}</span>
                    </div>

                    {/* Annual Value in Tabular Geometric Sans */}
                    <div className="row-col col-val tabular">
                      <div className="annual-amount">{format(contract.annualized_value || 0)}</div>
                      <div className="monthly-amount">{format((contract.annualized_value || 0) / 12)}/mo</div>
                    </div>

                    {/* Understated Action Trigger Button */}
                    <div className="row-col col-action">
                      <motion.button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onResolveContract ? onResolveContract(contract.id) : onSelectContract?.(contract.id);
                        }}
                        className="ledger-resolve-btn"
                        whileHover={isReduced ? {} : { scale: 1.05 }}
                        whileTap={{ scale: 0.94 }}
                        transition={spring.snappy}
                        aria-label={`Resolve ${contract.vendor_name}`}
                      >
                        <ChevronRight size={15} strokeWidth={2} className="resolve-arrow" />
                      </motion.button>
                    </div>
                  </div>

                  {/* Mobile Card Layout View (< 768px) */}
                  <div className="mobile-card-content">
                    <div className="mobile-card-row-top">
                      <div className="mobile-card-vendor">{contract.vendor_name}</div>
                      <StatusBadge
                        status={contract.urgency_tier?.toLowerCase() || 'safe'}
                        customLabel={contract.urgency_tier || 'Safe'}
                      />
                    </div>
                    <div className="mobile-card-row-mid">
                      <div className="mobile-date-text">
                        <span className="mobile-date-label">Deadline: </span>
                        <span className="tabular">{dropDeadFormatted}</span>
                      </div>
                      <div className="mobile-days-badge">
                        <StatusBadge
                          status={contract.urgency_tier?.toLowerCase() || 'safe'}
                          customLabel={daysBadgeLabel}
                          isDaysBadge={true}
                          isNegative={isPast}
                        />
                      </div>
                    </div>
                    <div className="mobile-card-row-bottom">
                      <div className="mobile-cost-wrap">
                        <span className="mobile-cost-label">Annual cost</span>
                        <span className="mobile-card-cost tabular">{format(contract.annualized_value || 0)}/yr</span>
                      </div>
                      <button
                        type="button"
                        className="mobile-card-resolve-cta"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectContract?.(contract.id);
                        }}
                      >
                        <span>Resolve</span>
                        <ChevronRight size={14} strokeWidth={2.4} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
