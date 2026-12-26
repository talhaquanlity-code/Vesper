import { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, LayoutList, LayoutGrid, Users, ChevronDown, ChevronRight } from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useAuth } from '../store/authContext.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { LedgerCard } from '../components/LedgerCard.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { SegmentedControl } from '../components/ui/SegmentedControl.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

export function Contracts() {
  const {
    enrichedContracts,
    updateContract,
    resolveInReview,
    filterOptions,
    selectContract,
    selectedContractId
  } = useRadar();

  const [viewMode, setViewMode] = useState('table'); // 'table' | 'by_owner'
  const [displayMode, setDisplayMode] = useState('rows'); // 'rows' | 'boxes'
  const [expandedOwners, setExpandedOwners] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);
  const [showOwnerSelect, setShowOwnerSelect] = useState(false);

  const isReduced = prefersReducedMotion();
  const { format } = useCurrency();
  const { currentUser, ROLES } = useAuth();
  const isAdmin = currentUser?.role === ROLES.ADMIN;
  const isNameBlurred = (name) => {
    if (isAdmin) return false;
    if (!name || name === currentUser?.name || name === currentUser?.id) return false;
    return true;
  };

  const toggleOwnerCollapse = (owner) => {
    setExpandedOwners(prev => ({ ...prev, [owner]: !prev[owner] }));
    haptics.impactLight();
  };

  const handleToggleSelect = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
    haptics.impactLight();
  };

  const handleSelectAll = () => {
    if (selectedIds.length === enrichedContracts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(enrichedContracts.map(c => c.id));
    }
  };

  const handleBulkMarkInReview = () => {
    selectedIds.forEach(id => resolveInReview(id));
    setSelectedIds([]);
    haptics.impactMedium();
  };

  const handleBulkArchive = () => {
    selectedIds.forEach(id => updateContract(id, { status: 'Archived' }));
    setSelectedIds([]);
    haptics.impactMedium();
  };

  const handleBulkChangeOwner = (newOwner) => {
    if (!newOwner) return;
    selectedIds.forEach(id => updateContract(id, { owner_name: newOwner }));
    setSelectedIds([]);
    setShowOwnerSelect(false);
    haptics.impactMedium();
  };

  const handleExportSelected = () => {
    const selected = enrichedContracts.filter(c => selectedIds.includes(c.id));
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(selected, null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = `vesper_contracts_${selectedIds.length}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Group by owner for 'by_owner' mode (active commitments only so exposure matches Radar)
  const contractsByOwner = useMemo(() => {
    const groups = {};
    enrichedContracts
      .filter(c => c.status === 'Active' || c.status === 'In Review')
      .forEach(c => {
        const owner = c.owner_name || 'Unassigned';
        if (!groups[owner]) {
          groups[owner] = { owner, contracts: [], totalValue: 0 };
        }
        groups[owner].contracts.push(c);
        groups[owner].totalValue += (c.annualized_value || 0);
      });
    return Object.values(groups).sort((a, b) => b.totalValue - a.totalValue);
  }, [enrichedContracts]);

  return (
    <motion.div
      initial={isReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', flexDirection: 'column', gap: 24, position: 'relative' }}
    >
      {/* Top Controls: Table / By Owner Segmented Switch */}
      <div data-tour="contracts-controls" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="micro-label hidden md:inline" style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-3)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            View layout:
          </span>
          <SegmentedControl
            options={[
              { id: 'table', label: 'All Contracts', icon: LayoutList, count: enrichedContracts.length },
              { id: 'by_owner', label: 'By Team', icon: Users, count: contractsByOwner.length }
            ]}
            value={viewMode}
            onChange={(val) => {
              setViewMode(val);
              haptics.impactLight();
            }}
            layoutId="contracts-view-mode-pill"
          />
        </div>

        {viewMode === 'table' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 2,
                padding: 3,
                borderRadius: 999,
                backgroundColor: '#F3F3F0',
                border: '1px solid #E6E6E3'
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setDisplayMode('rows');
                  haptics.impactLight();
                }}
                style={{
                  height: 28,
                  padding: '0 10px',
                  borderRadius: 999,
                  border: 'none',
                  backgroundColor: displayMode === 'rows' ? '#FFFFFF' : 'transparent',
                  color: displayMode === 'rows' ? '#111111' : '#6B6B68',
                  fontSize: 12,
                  fontWeight: displayMode === 'rows' ? 600 : 500,
                  boxShadow: displayMode === 'rows' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  cursor: 'pointer'
                }}
              >
                <LayoutList size={13} />
                <span>Rows</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDisplayMode('boxes');
                  haptics.impactLight();
                }}
                style={{
                  height: 28,
                  padding: '0 10px',
                  borderRadius: 999,
                  border: 'none',
                  backgroundColor: displayMode === 'boxes' ? '#FFFFFF' : 'transparent',
                  color: displayMode === 'boxes' ? '#111111' : '#6B6B68',
                  fontSize: 12,
                  fontWeight: displayMode === 'boxes' ? 600 : 500,
                  boxShadow: displayMode === 'boxes' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  cursor: 'pointer'
                }}
              >
                <LayoutGrid size={13} />
                <span>Boxes</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleSelectAll}
              className="btn-secondary"
              style={{ height: 32, fontSize: 12 }}
            >
              {selectedIds.length === enrichedContracts.length ? 'Deselect all' : 'Select all'}
            </button>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      {viewMode === 'table' ? (
        <LedgerCard
          isFullView={true}
          displayMode={displayMode}
          selectedIds={selectedIds}
          selectedContractId={selectedContractId}
          onToggleSelect={handleToggleSelect}
          onSelectContract={selectContract}
        />
      ) : (
        /* By Team Grouped View (collapsible per person) */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {contractsByOwner.map((group) => {
            const initial = group.owner[0].toUpperCase();
            const isCollapsed = !expandedOwners[group.owner];
            return (
              <div key={group.owner} className="vesper-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: isCollapsed ? 0 : 16 }}>
                <button
                  type="button"
                  onClick={() => toggleOwnerCollapse(group.owner)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="vendor-avatar-circle">
                      {initial}
                    </div>
                    <div>
                      <h3
                        style={{
                          fontSize: 16,
                          fontWeight: 700,
                          margin: 0,
                          color: 'var(--ink)',
                          ...(isNameBlurred(group.owner) ? { filter: 'blur(5px)', userSelect: 'none' } : {})
                        }}
                      >
                        {group.owner}
                      </h3>
                      <span style={{ fontSize: 12, color: 'var(--ink-3)' }}>
                        {group.contracts.length} active {group.contracts.length === 1 ? 'contract' : 'contracts'}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--ink)', fontFeatureSettings: '"tnum"' }}>
                        {format(group.totalValue)}
                      </div>
                      <span style={{ fontSize: 11.5, color: 'var(--ink-3)' }}>Total exposure</span>
                    </div>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        backgroundColor: '#F4F4F2',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--ink)'
                      }}
                    >
                      {isCollapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                    </span>
                  </div>
                </button>

                {/* Collapsible Contract Rows inside Team member card */}
                {!isCollapsed && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {group.contracts.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => selectContract(c.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 14px',
                          borderRadius: 'var(--radius-inner)',
                          backgroundColor: 'var(--surface-2)',
                          cursor: 'pointer'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>{c.vendor_name}</div>
                          <div style={{ fontSize: 12, color: 'var(--ink-3)' }}>
                            {c.contract_name || c.category} &middot; {c.category}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <StatusBadge status={c.urgency_tier?.toLowerCase() || 'safe'} />
                          <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)', fontFeatureSettings: '"tnum"' }}>
                            {format(c.annualized_value || 0)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Sticky Bulk Action Bar rendered in portal so fixed positioning is never trapped by transforms */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {selectedIds.length > 0 && (
            <motion.div
              initial={isReduced ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={spring.soft}
              style={{
                position: 'fixed',
                bottom: 24,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 80,
                backgroundColor: '#F2F2EF',
                color: 'var(--ink)',
                border: '1px solid #D8D8D4',
                borderRadius: 'var(--radius-pill)',
                padding: '10px 18px',
                boxShadow: '0 12px 32px rgba(17, 17, 17, 0.14)',
                display: 'flex',
                alignItems: 'center',
                gap: 14
              }}
            >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--lime)',
                  color: 'var(--canvas)',
                  fontWeight: 800,
                  fontFeatureSettings: '"tnum"'
                }}
              >
                {selectedIds.length}
              </span>
              <span>selected</span>
            </div>

            <div style={{ width: 1, height: 20, backgroundColor: 'var(--surface-3)' }} />

            {/* Actions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                onClick={() => setShowOwnerSelect(prev => !prev)}
                className="btn-secondary"
                style={{ height: 32, fontSize: 12.5, backgroundColor: '#FFFFFF', border: '1px solid #DCDCD8', borderRadius: 999, padding: '0 12px' }}
              >
                Change owner
              </button>

              <button
                type="button"
                onClick={handleBulkMarkInReview}
                className="btn-secondary"
                style={{ height: 32, fontSize: 12.5, backgroundColor: '#FFFFFF', border: '1px solid #DCDCD8', borderRadius: 999, padding: '0 12px' }}
              >
                Mark in review
              </button>

              <button
                type="button"
                onClick={handleBulkArchive}
                className="btn-secondary"
                style={{ height: 32, fontSize: 12.5, backgroundColor: '#FFFFFF', border: '1px solid #DCDCD8', borderRadius: 999, padding: '0 12px' }}
              >
                Archive
              </button>

              <button
                type="button"
                onClick={handleExportSelected}
                className="btn-secondary"
                style={{ height: 32, fontSize: 12.5, color: 'var(--lime-text)', backgroundColor: '#FFFFFF', border: '1px solid #DCDCD8', borderRadius: 999, padding: '0 12px' }}
              >
                Export
              </button>

              <button
                type="button"
                onClick={() => setSelectedIds([])}
                aria-label="Cancel selection"
                style={{ display: 'flex', alignItems: 'center', color: 'var(--ink-3)', marginLeft: 4 }}
              >
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>

            {/* Owner select floating popover */}
            {showOwnerSelect && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 'calc(100% + 12px)',
                  left: 0,
                  backgroundColor: 'var(--surface-3)',
                  color: 'var(--ink)',
                  borderRadius: 'var(--radius-inner)',
                  boxShadow: 'var(--shadow-float)',
                  padding: 8,
                  minWidth: 160,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4
                }}
              >
                {filterOptions?.owners?.map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => handleBulkChangeOwner(o)}
                    style={{
                      textAlign: 'left',
                      padding: '6px 10px',
                      borderRadius: 8,
                      fontSize: 13,
                      fontWeight: 500,
                      color: 'var(--ink)',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--surface-4)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    {o}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
      )}
    </motion.div>
  );
}
