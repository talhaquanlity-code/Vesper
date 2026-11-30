import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Archive, UserCheck, CheckSquare, X, Check, LayoutList, Users } from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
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
  const [selectedIds, setSelectedIds] = useState([]);
  const [showOwnerSelect, setShowOwnerSelect] = useState(false);

  const isReduced = prefersReducedMotion();
  const { format } = useCurrency();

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

  // Group by owner for 'by_owner' mode
  const contractsByOwner = useMemo(() => {
    const groups = {};
    enrichedContracts.forEach(c => {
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
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="micro-label" style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-3)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            View layout:
          </span>
          <SegmentedControl
            options={[
              { id: 'table', label: 'All Contracts', icon: LayoutList, count: enrichedContracts.length },
              { id: 'by_owner', label: 'By Owner', icon: Users, count: contractsByOwner.length }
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
          <button
            type="button"
            onClick={handleSelectAll}
            className="btn-secondary"
            style={{ height: 32, fontSize: 12 }}
          >
            {selectedIds.length === enrichedContracts.length ? 'Deselect all' : 'Select all'}
          </button>
        )}
      </div>

      {/* Main Content Area */}
      {viewMode === 'table' ? (
        <LedgerCard
          isFullView={true}
          selectedIds={selectedIds}
          selectedContractId={selectedContractId}
          onToggleSelect={handleToggleSelect}
          onSelectContract={selectContract}
        />
      ) : (
        /* By Owner Grouped View */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {contractsByOwner.map((group) => {
            const initial = group.owner[0].toUpperCase();
            return (
              <div key={group.owner} className="vesper-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="vendor-avatar-circle">
                      {initial}
                    </div>
                    <div>
                      <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--ink)' }}>{group.owner}</h3>
                      <span style={{ fontSize: 12, color: 'var(--ink-3)' }}>
                        {group.contracts.length} active {group.contracts.length === 1 ? 'contract' : 'contracts'}
                      </span>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--ink)', fontFeatureSettings: '"tnum"' }}>
                      {format(group.totalValue)}
                    </div>
                    <span style={{ fontSize: 11.5, color: 'var(--ink-3)' }}>Total exposure</span>
                  </div>
                </div>

                {/* Contract Rows inside Owner card */}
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
              </div>
            );
          })}
        </div>
      )}

      {/* Sticky Bulk Action Bar rising from bottom with spring.soft */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={isReduced ? false : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={spring.soft}
            style={{
              position: 'fixed',
              bottom: 28,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 80,
              backgroundColor: 'var(--surface-2)',
              color: 'var(--ink)',
              borderRadius: 'var(--radius-pill)',
              padding: '10px 20px',
              boxShadow: 'var(--shadow-float)',
              display: 'flex',
              alignItems: 'center',
              gap: 16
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
                style={{ height: 32, fontSize: 12.5 }}
              >
                Change owner
              </button>

              <button
                type="button"
                onClick={handleBulkMarkInReview}
                className="btn-secondary"
                style={{ height: 32, fontSize: 12.5 }}
              >
                Mark in review
              </button>

              <button
                type="button"
                onClick={handleBulkArchive}
                className="btn-secondary"
                style={{ height: 32, fontSize: 12.5 }}
              >
                Archive
              </button>

              <button
                type="button"
                onClick={handleExportSelected}
                className="btn-secondary"
                style={{ height: 32, fontSize: 12.5, color: 'var(--lime-text)' }}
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
      </AnimatePresence>
    </motion.div>
  );
}
