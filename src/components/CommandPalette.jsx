import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Command } from 'cmdk';
import { motion } from 'framer-motion';
import {
  Search,
  FileText,
  Plus,
  Compass,
  ArrowRight,
  Clock,
  PiggyBank,
  AlertCircle,
  X
} from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useAuth } from '../store/authContext.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { pauseSmoothScroll, resumeSmoothScroll } from '../lib/motion/lenis.js';
import { haptics } from '../utils/haptics.js';

export function CommandPalette({ isOpen, onClose, onOpenAddDrawer }) {
  const { setView, selectContract, enrichedContracts = [] } = useRadar();
  const { canAccessPage, canViewNumbers } = useAuth();
  const { format, symbol } = useCurrency();
  const isReduced = prefersReducedMotion();

  useEffect(() => {
    if (isOpen) {
      pauseSmoothScroll();
    } else {
      resumeSmoothScroll();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelectView = (viewName) => {
    haptics.impactLight();
    setView(viewName);
    onClose();
  };

  const handleSelectContract = (id) => {
    haptics.impactLight();
    selectContract(id);
    onClose();
  };

  const handleOpenAdd = () => {
    haptics.impactMedium();
    onClose();
    onOpenAddDrawer();
  };

  const criticalContracts = enrichedContracts.filter(c => c.status === 'Active' && c.urgency_tier === 'Critical');

  return createPortal(
    <div
      className="palette-backdrop fixed inset-0 flex items-start justify-center pt-[14vh] px-4 bg-black/60 backdrop-blur-md"
      style={{ zIndex: 1300 }}
      onClick={onClose}
    >
      <motion.div
        data-lenis-prevent="true"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        initial={isReduced ? false : { opacity: 0, scale: 0.94, y: -10, filter: 'blur(6px)' }}
        animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
        exit={{ opacity: 0, scale: 0.96, y: -6, filter: 'blur(4px)' }}
        transition={spring.snappy}
        className="w-full max-w-[600px] rounded-3xl overflow-hidden shadow-2xl border"
        style={{
          backgroundColor: '#FFFFFF',
          borderColor: '#E8E8E4',
          boxShadow: '0 24px 64px -12px rgba(0, 0, 0, 0.35)',
          fontFamily: 'var(--font-sans)'
        }}
      >
        <Command label="Global Command Menu" className="w-full flex flex-col">
          {/* Search Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '14px 18px',
              borderBottom: '1px solid #F0F0EE'
            }}
          >
            <Search size={17} strokeWidth={2} style={{ color: '#8A8A8A', flexShrink: 0 }} />
            <Command.Input
              autoFocus
              placeholder="Search contracts, vendors, or jump to…"
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontSize: 14.5,
                fontWeight: 500,
                color: '#111111'
              }}
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close command palette"
              style={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                backgroundColor: '#F4F4F2',
                color: '#111111',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                cursor: 'pointer'
              }}
            >
              <X size={14} strokeWidth={2.2} />
            </button>
          </div>

          {/* List Results */}
          <Command.List
            className="max-h-[380px] overflow-y-auto scrollbar-none"
            style={{ color: '#111111', padding: '10px 12px' }}
          >
            <Command.Empty className="py-8 text-center text-sm font-medium" style={{ color: 'var(--ink-3)' }}>
              No matching contracts or commands found.
            </Command.Empty>

            {/* Quick Actions */}
            <Command.Group heading="Quick Actions" className="px-2 py-1 text-[11px] font-semibold tracking-wide" style={{ color: '#8A8A8A', textTransform: 'none' }}>
              <Command.Item
                onSelect={handleOpenAdd}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer hover:bg-[var(--surface-3)] transition-colors my-0.5 text-sm font-medium"
              >
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'var(--lime-tint)', color: 'var(--lime-text)' }}>
                    <Plus size={15} strokeWidth={2.5} />
                  </div>
                  <span>Add new contract entry</span>
                </div>
                <kbd className="text-xs px-2 py-0.5 rounded bg-[var(--surface-2)] font-mono text-[var(--ink-3)]">⌘N</kbd>
              </Command.Item>

              {criticalContracts.length > 0 && (
                <Command.Item
                  onSelect={() => handleSelectContract(criticalContracts[0].id)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer hover:bg-[var(--surface-3)] transition-colors my-0.5 text-sm font-medium"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                      <AlertCircle size={15} strokeWidth={2.5} />
                    </div>
                    <span>Resolve most critical: <strong>{criticalContracts[0].vendor_name}</strong></span>
                  </div>
                  <span className="text-xs font-semibold text-rose-500">
                    {criticalContracts[0].days_until_notice}d left
                  </span>
                </Command.Item>
              )}
            </Command.Group>

            {/* Navigation */}
            <Command.Group heading="Navigation" className="px-2 py-1 mt-2 text-[11px] font-semibold tracking-wide" style={{ color: '#8A8A8A', textTransform: 'none' }}>
              {canAccessPage('radar') && (
                <Command.Item
                  onSelect={() => handleSelectView('radar')}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer hover:bg-[var(--surface-3)] transition-colors my-0.5 text-sm font-medium"
                >
                  <div className="flex items-center gap-3">
                    <Compass size={16} strokeWidth={2} style={{ color: 'var(--ink-2)' }} />
                    <span>Operations Radar</span>
                  </div>
                  <ArrowRight size={13} style={{ color: 'var(--ink-3)' }} />
                </Command.Item>
              )}

              {canAccessPage('contracts') && (
                <Command.Item
                  onSelect={() => handleSelectView('contracts')}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer hover:bg-[var(--surface-3)] transition-colors my-0.5 text-sm font-medium"
                >
                  <div className="flex items-center gap-3">
                    <FileText size={16} strokeWidth={2} style={{ color: 'var(--ink-2)' }} />
                    <span>Contracts Directory</span>
                  </div>
                  <ArrowRight size={13} style={{ color: 'var(--ink-3)' }} />
                </Command.Item>
              )}

              {canAccessPage('reminders') && (
                <Command.Item
                  onSelect={() => handleSelectView('reminders')}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer hover:bg-[var(--surface-3)] transition-colors my-0.5 text-sm font-medium"
                >
                  <div className="flex items-center gap-3">
                    <Clock size={16} strokeWidth={2} style={{ color: 'var(--ink-2)' }} />
                    <span>Reminders Cadence</span>
                  </div>
                  <ArrowRight size={13} style={{ color: 'var(--ink-3)' }} />
                </Command.Item>
              )}

              {canAccessPage('savings') && (
                <Command.Item
                  onSelect={() => handleSelectView('savings')}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer hover:bg-[var(--surface-3)] transition-colors my-0.5 text-sm font-medium"
                >
                  <div className="flex items-center gap-3">
                    <PiggyBank size={16} strokeWidth={2} style={{ color: 'var(--ink-2)' }} />
                    <span>Savings & Audit Log</span>
                  </div>
                  <ArrowRight size={13} style={{ color: 'var(--ink-3)' }} />
                </Command.Item>
              )}
            </Command.Group>

            {/* Contracts */}
            <Command.Group heading="Contracts" className="px-2 py-1 mt-2 text-[11px] font-semibold tracking-wide" style={{ color: '#8A8A8A', textTransform: 'none' }}>
              {enrichedContracts.map((c) => (
                <Command.Item
                  key={c.id}
                  value={`${c.vendor_name} ${c.contract_name || ''} ${c.category || ''}`}
                  onSelect={() => handleSelectContract(c.id)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer hover:bg-[var(--surface-3)] transition-colors my-0.5 text-sm font-medium"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs" style={{ backgroundColor: 'var(--surface-3)', color: 'var(--ink)' }}>
                      {(c.vendor_name || 'V')[0].toUpperCase()}
                    </div>
                    <div className="truncate">
                      <div className="font-semibold truncate">{c.vendor_name}</div>
                      <div className="text-xs text-[var(--ink-3)] truncate">
                        {c.contract_name || c.category} &middot; {canViewNumbers ? format(c.annualized_value || 0) : `${symbol}••••`}/yr
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold tabular-nums ml-2 shrink-0" style={{ color: 'var(--ink-2)' }}>
                    {c.days_until_notice >= 0 ? `${c.days_until_notice}d left` : 'Missed'}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>

          {/* Footer Bar */}
          <div
            className="border-t flex items-center justify-between text-xs font-medium"
            style={{ padding: '10px 18px', borderColor: 'var(--surface-3)', color: 'var(--ink-3)' }}
          >
            <div className="flex items-center gap-3">
              <span>
                Use <kbd className="rounded bg-[var(--surface-2)] font-mono" style={{ padding: '2px 6px' }}>↑</kbd>{' '}
                <kbd className="rounded bg-[var(--surface-2)] font-mono" style={{ padding: '2px 6px' }}>↓</kbd> to navigate
              </span>
              <span>
                <kbd className="rounded bg-[var(--surface-2)] font-mono" style={{ padding: '2px 6px' }}>↵</kbd> to select
              </span>
            </div>
            <span>{enrichedContracts.length} contracts loaded</span>
          </div>
        </Command>
      </motion.div>
    </div>,
    document.body
  );
}
