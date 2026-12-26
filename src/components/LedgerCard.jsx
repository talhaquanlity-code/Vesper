import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  ChevronRight,
  Check,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Eye,
  FileText
} from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useAuth } from '../store/authContext.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { StatusBadge } from './StatusBadge.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { parseUTCDate } from '../engine/dateUtils.js';
import { haptics } from '../utils/haptics.js';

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
  maxRows = null,
  showViewAll = false,
  selectedIds = [],
  onToggleSelect,
  onSelectAll,
  displayMode = 'rows'
}) {
  const { filteredContracts = [], filters, setFilters, setView, resolveRenew, resolveInReview } = useRadar();
  const { currentUser, ROLES, shouldBlurName, canViewNumbers } = useAuth();
  const isAdmin = currentUser?.role === ROLES.ADMIN;
  const isOwnerBlurred = (name) => (!isAdmin && !!name && name !== currentUser?.name && name !== currentUser?.id) || shouldBlurName(name);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTierTab, setActiveTierTab] = useState('All');
  const [sortField, setSortField] = useState('days_until_notice');
  const [sortDir, setSortDir] = useState('asc');
  const [quickResolveId, setQuickResolveId] = useState(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );

  React.useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isReduced = prefersReducedMotion();
  const { format, symbol } = useCurrency();
  const displayAmt = (val) => (canViewNumbers ? format(val) : `${symbol}••••`);

  const isActiveContract = (c) => c.status === 'Active' || c.status === 'In Review';

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'annualized_value' ? 'desc' : 'asc');
    }
    haptics.impactLight();
  };

  // Filtered & sorted dataset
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
    if (activeTierTab === 'Resolved') {
      list = list.filter(c => !isActiveContract(c));
    } else if (activeTierTab === 'All') {
      list = list.filter(isActiveContract);
    } else {
      list = list.filter(c => isActiveContract(c) && c.urgency_tier === activeTierTab);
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

    // Sort
    const sorted = [...list].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'annualized_value') {
        cmp = (a.annualized_value || 0) - (b.annualized_value || 0);
      } else if (sortField === 'owner_name') {
        cmp = (a.owner_name || '').localeCompare(b.owner_name || '');
      } else if (sortField === 'drop_dead_date') {
        cmp = (a.drop_dead_date || '').localeCompare(b.drop_dead_date || '');
      } else {
        cmp = (a.days_until_notice ?? 9999) - (b.days_until_notice ?? 9999);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return sorted;
  }, [filteredContracts, selectedWeek, activeTierTab, searchQuery, sortField, sortDir]);

  // Tab counts (active/in-review contracts for urgency tiers, resolved separately)
  const tabCounts = useMemo(() => {
    const activeOnly = filteredContracts.filter(isActiveContract);
    const resolvedOnly = filteredContracts.filter(c => !isActiveContract(c));
    return {
      All: activeOnly.length,
      Critical: activeOnly.filter(c => c.urgency_tier === 'Critical').length,
      'Action Window': activeOnly.filter(c => c.urgency_tier === 'Action Window').length,
      Safe: activeOnly.filter(c => c.urgency_tier === 'Safe').length,
      Missed: activeOnly.filter(c => c.urgency_tier === 'Missed').length,
      Resolved: resolvedOnly.length
    };
  }, [filteredContracts]);

  const tabs = [
    { key: 'All', label: 'All' },
    { key: 'Critical', label: 'Critical' },
    { key: 'Action Window', label: 'Action window' },
    { key: 'Safe', label: 'Safe' },
    { key: 'Missed', label: 'Locked-In' },
    { key: 'Resolved', label: 'Resolved' }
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

      {/* Desktop Table Header (Sortable columns, only in rows mode) */}
      {displayMode === 'rows' && (
        <div className="ledger-table-head">
          <div className="head-col head-vendor">Vendor & contract</div>
          <button
            type="button"
            onClick={() => handleSort('drop_dead_date')}
            className="head-col head-notice"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', font: 'inherit', padding: 0 }}
          >
            <span>Last day to act</span>
            {sortField === 'drop_dead_date' ? (sortDir === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} />) : <ArrowUpDown size={11} style={{ opacity: 0.45 }} />}
          </button>
          <button
            type="button"
            onClick={() => handleSort('days_until_notice')}
            className="head-col head-badge"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', font: 'inherit', padding: 0 }}
          >
            <span>Days left</span>
            {sortField === 'days_until_notice' ? (sortDir === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} />) : <ArrowUpDown size={11} style={{ opacity: 0.45 }} />}
          </button>
          <button
            type="button"
            onClick={() => handleSort('owner_name')}
            className="head-col head-owner"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', font: 'inherit', padding: 0 }}
          >
            <span>Owner</span>
            {sortField === 'owner_name' ? (sortDir === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} />) : <ArrowUpDown size={11} style={{ opacity: 0.45 }} />}
          </button>
          <button
            type="button"
            onClick={() => handleSort('annualized_value')}
            className="head-col head-val"
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4, background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', font: 'inherit', padding: 0 }}
          >
            <span>Annual value</span>
            {sortField === 'annualized_value' ? (sortDir === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} />) : <ArrowUpDown size={11} style={{ opacity: 0.45 }} />}
          </button>
          <div className="head-col head-action">Action</div>
        </div>
      )}

      {/* Ledger Rows / Boxes */}
      {displayContracts.length === 0 ? (
        <div className="ledger-empty-state">
          <div className="empty-title">No contracts found</div>
          <p className="empty-subtitle">
            Try adjusting your search query, status filters, or selected week.
          </p>
        </div>
      ) : displayMode === 'boxes' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12, marginTop: 6 }}>
          {displayContracts.map((contract) => {
            const isSelected = selectedIds.includes(contract.id);
            const initial = (contract.vendor_name || '?')[0].toUpperCase();
            const days = contract.days_until_notice;
            const daysLabel = days < 0 ? `${Math.abs(days)}d ago` : days === 0 ? 'Today' : `${days}d left`;

            return (
              <div
                key={contract.id}
                onClick={() => onSelectContract && onSelectContract(contract.id)}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: 20,
                  padding: 16,
                  border: isSelected ? '1.5px solid var(--ink)' : '1px solid #E8E8E5',
                  boxShadow: '0 2px 10px rgba(17, 17, 17, 0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    {onToggleSelect && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSelect(contract.id);
                        }}
                        aria-label={`Select ${contract.vendor_name}`}
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: 5,
                          border: isSelected ? '1.5px solid var(--ink)' : '1.5px solid #D4D4D0',
                          backgroundColor: isSelected ? 'var(--ink)' : '#F6F6F4',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          cursor: 'pointer'
                        }}
                      >
                        {isSelected && <Check size={11} color="#FFFFFF" strokeWidth={2.5} />}
                      </button>
                    )}

                    <div className="vendor-avatar-circle" style={{ width: 34, height: 34, fontSize: 13, flexShrink: 0 }}>
                      {initial}
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {contract.vendor_name}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ink-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {contract.contract_name || contract.category}
                      </div>
                    </div>
                  </div>

                  <StatusBadge status={contract.urgency_tier?.toLowerCase() || 'safe'} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '8px 10px', borderRadius: 12, backgroundColor: '#F6F6F4' }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--ink-3)' }}>Owner</div>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: 'var(--ink)',
                        ...(isOwnerBlurred(contract.owner_name) ? { filter: 'blur(5px)', userSelect: 'none' } : {})
                      }}
                    >
                      {contract.owner_name || 'Unassigned'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 11, color: 'var(--ink-3)' }}>Notice</div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: days <= 14 ? '#E11D48' : 'var(--ink)' }}>
                      {daysLabel}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--ink)', fontFeatureSettings: '"tnum"' }}>
                      {displayAmt(contract.annualized_value || 0)}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-3)', fontFeatureSettings: '"tnum"' }}>
                      {displayAmt(Math.round((contract.annualized_value || 0) / 12))}/mo
                    </div>
                  </div>

                  <span
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: '#F2F2EF',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--ink)'
                    }}
                  >
                    <ChevronRight size={14} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="ledger-rows-container">
          <AnimatePresence mode="popLayout" initial={false}>
            {(isMobile && !isFullView ? displayContracts.slice(0, 4) : maxRows ? displayContracts.slice(0, maxRows) : displayContracts).map((contract, index) => {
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
                      <span
                        className="owner-mini-name"
                        style={isOwnerBlurred(contract.owner_name) ? { filter: 'blur(5px)', userSelect: 'none' } : undefined}
                      >
                        {contract.owner_name}
                      </span>
                    </div>

                    {/* Annual Value in Tabular Geometric Sans */}
                    <div className="row-col col-val tabular">
                      <div className="annual-amount">{displayAmt(contract.annualized_value || 0)}</div>
                      <div className="monthly-amount">{displayAmt((contract.annualized_value || 0) / 12)}/mo</div>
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
                        <span className="mobile-card-cost tabular">{displayAmt(contract.annualized_value || 0)}/yr</span>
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

          {((isMobile && !isFullView && displayContracts.length > 4) || (showViewAll && maxRows && displayContracts.length > maxRows)) && (
            <button
              type="button"
              onClick={() => setView('contracts')}
              style={{
                width: '100%',
                marginTop: 8,
                height: 40,
                borderRadius: 999,
                backgroundColor: 'var(--surface-2)',
                border: '1px solid var(--card-border)',
                color: 'var(--ink)',
                fontSize: 13,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                cursor: 'pointer'
              }}
            >
              <span>View all {displayContracts.length} contracts</span>
              <ChevronRight size={15} strokeWidth={2.2} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
