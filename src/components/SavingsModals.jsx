import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Check, Plus, Sparkles, Target, Trash2, TrendingDown, X } from 'lucide-react';
import { useCurrency } from '../store/currencyContext.jsx';
import { annualizedValue } from '../engine/calculations.js';
import { haptics } from '../utils/haptics.js';

const CATEGORY_OPTIONS = [
  { value: 'SaaS', label: 'SaaS' },
  { value: 'Vendor Retainer', label: 'Vendor Retainers' },
  { value: 'InfraMix', label: 'Infra, Lease & Risk (Combined)' },
  { value: 'Lease', label: 'Lease & Workspace' },
  { value: 'Telecom', label: 'Telecom & Network' },
  { value: 'Insurance', label: 'Insurance' },
  { value: 'All', label: 'All Categories' }
];

export function LogSavingsModal({
  contracts = [],
  initialPick = null,
  today,
  currentSavedUSD = 0,
  annualTargetUSD = 140000,
  onClose,
  onResolveCancel,
  onResolveRenegotiate
}) {
  const { format } = useCurrency();

  const eligibleContracts = useMemo(() => {
    return contracts
      .filter(c => c.status === 'Active' || c.status === 'In Review')
      .sort((a, b) => {
        const aUpcoming = (a.days_until_notice ?? -1) >= 0 ? 0 : 1;
        const bUpcoming = (b.days_until_notice ?? -1) >= 0 ? 0 : 1;
        if (aUpcoming !== bUpcoming) return aUpcoming - bUpcoming;
        return (a.days_until_notice ?? 999) - (b.days_until_notice ?? 999);
      });
  }, [contracts]);

  const defaultContract = initialPick?.contract || eligibleContracts[0] || null;

  const [selectedId, setSelectedId] = useState(defaultContract?.id || '');
  const [mode, setMode] = useState('renegotiate'); // 'renegotiate' | 'cancel'
  const [newCostInput, setNewCostInput] = useState(() => {
    if (!defaultContract) return '';
    const pct = initialPick?.estPct ? (100 - initialPick.estPct) / 100 : 0.85;
    return String(Math.max(1, Math.round(defaultContract.cost_amount * pct)));
  });
  const [noticeDate, setNoticeDate] = useState(today || '');
  const [noteInput, setNoteInput] = useState(() => {
    if (initialPick?.strategy) {
      return `${initialPick.strategy}: negotiated ${initialPick.estPct}% rate reduction prior to notice deadline.`;
    }
    return '';
  });
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeContract = useMemo(() => {
    return eligibleContracts.find(c => c.id === selectedId) || eligibleContracts[0] || null;
  }, [eligibleContracts, selectedId]);

  const handleSelectContract = (nextId) => {
    setSelectedId(nextId);
    const found = eligibleContracts.find(c => c.id === nextId);
    if (found) {
      setNewCostInput(String(Math.max(1, Math.round(found.cost_amount * 0.85))));
      setErrorMsg('');
    }
  };

  const applyDiscountPreset = (discountFraction) => {
    if (!activeContract) return;
    const discounted = Math.max(1, Math.round(activeContract.cost_amount * (1 - discountFraction)));
    setNewCostInput(String(discounted));
    haptics.selectionChanged();
  };

  const previewStats = useMemo(() => {
    if (!activeContract) {
      return { currentAnnual: 0, nextAnnual: 0, deltaSaved: 0, oldPct: 0, newPct: 0 };
    }
    const currentAnnual = annualizedValue(activeContract.cost_amount, activeContract.billing_cycle);
    const nextAnnual =
      mode === 'cancel'
        ? 0
        : annualizedValue(Number(newCostInput) || 0, activeContract.billing_cycle);
    const deltaSaved = mode === 'cancel' ? currentAnnual : Math.max(0, currentAnnual - nextAnnual);
    const target = Math.max(1, annualTargetUSD);
    const oldPct = Math.round((currentSavedUSD / target) * 100);
    const newPct = Math.round(((currentSavedUSD + deltaSaved) / target) * 100);
    return { currentAnnual, nextAnnual, deltaSaved, oldPct, newPct };
  }, [activeContract, mode, newCostInput, currentSavedUSD, annualTargetUSD]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!activeContract) return;

    if (mode === 'renegotiate') {
      const parsedCost = Number(newCostInput);
      if (isNaN(parsedCost) || parsedCost <= 0) {
        setErrorMsg('Enter a valid positive cost for the renegotiated term.');
        return;
      }
      if (parsedCost >= activeContract.cost_amount) {
        setErrorMsg(`New cost must be lower than current $${activeContract.cost_amount.toLocaleString()} / ${activeContract.billing_cycle} to log savings.`);
        return;
      }
      onResolveRenegotiate(activeContract.id, {
        newCostAmount: parsedCost,
        reasonNote:
          noteInput.trim() ||
          `Renegotiated ${activeContract.vendor_name} down to $${parsedCost.toLocaleString()} / ${activeContract.billing_cycle}.`
      });
    } else {
      onResolveCancel(activeContract.id, {
        noticeSentDate: noticeDate || today,
        note:
          noteInput.trim() ||
          `Non-renewal notice served for ${activeContract.vendor_name}. Preserved full annual commitment.`
      });
    }

    haptics.notificationSuccess();
    onClose();
  };

  return createPortal(
    <div className="sav3-modal-backdrop" onClick={onClose}>
      <div
        className="sav3-modal-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Log contract savings"
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                backgroundColor: '#C8F031',
                color: '#111111',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <TrendingDown size={18} strokeWidth={2.4} />
            </span>
            <div>
              <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: '#111111' }}>
                Log Verified Savings
              </h3>
              <p style={{ fontSize: 12, color: '#767672', margin: 0 }}>
                Resolve an active contract via rate renegotiation or non-renewal
              </p>
            </div>
          </div>

          <button type="button" onClick={onClose} className="sav3-icon-circle" aria-label="Close modal">
            <X size={15} />
          </button>
        </div>

        {eligibleContracts.length === 0 ? (
          <div style={{ padding: '24px 12px', textAlign: 'center', fontSize: 13.5, color: '#767672' }}>
            No active contracts available to resolve right now.
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Contract Picker */}
            <div>
              <label className="sav3-field-label">Select Active Agreement</label>
              <select
                value={activeContract?.id || ''}
                onChange={(e) => handleSelectContract(e.target.value)}
                className="sav3-field-input"
                style={{ cursor: 'pointer' }}
              >
                {eligibleContracts.map(c => {
                  const d = c.days_until_notice ?? 0;
                  const timing = d < 0 ? `${Math.abs(d)}d past notice` : `${d}d to notice`;
                  return (
                    <option key={c.id} value={c.id}>
                      {c.vendor_name} — {format(c.annualized_value || 0)}/yr ({timing})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Action Mode Switch */}
            <div>
              <label className="sav3-field-label">Resolution Strategy</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => {
                    setMode('renegotiate');
                    haptics.impactLight();
                  }}
                  style={{
                    padding: '11px 12px',
                    borderRadius: 14,
                    border: mode === 'renegotiate' ? '2px solid #111111' : '1.5px solid #E5E5E0',
                    backgroundColor: mode === 'renegotiate' ? '#F6F6F4' : '#FFFFFF',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#111111' }}>Renegotiate Rate</div>
                  <div style={{ fontSize: 11, color: '#767672', marginTop: 2 }}>Trim seats or lower unit cost</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('cancel');
                    haptics.impactLight();
                  }}
                  style={{
                    padding: '11px 12px',
                    borderRadius: 14,
                    border: mode === 'cancel' ? '2px solid #111111' : '1.5px solid #E5E5E0',
                    backgroundColor: mode === 'cancel' ? '#ECFCCB' : '#FFFFFF',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#111111' }}>Cancel / Exit</div>
                  <div style={{ fontSize: 11, color: '#4D7C0F', marginTop: 2 }}>100% annual cost avoided</div>
                </button>
              </div>
            </div>

            {/* Mode-Specific Inputs */}
            {mode === 'renegotiate' && activeContract && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <label className="sav3-field-label" style={{ marginBottom: 0 }}>
                    New Cost per {activeContract.billing_cycle} (USD) · Current: ${activeContract.cost_amount.toLocaleString()}
                  </label>
                </div>

                <input
                  type="number"
                  min="1"
                  step="1"
                  value={newCostInput}
                  onChange={(e) => setNewCostInput(e.target.value)}
                  className="sav3-field-input"
                  required
                />

                {/* Quick Discount Chips */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 11, color: '#767672', fontWeight: 600 }}>Quick trim:</span>
                  {[0.1, 0.15, 0.2, 0.3].map(frac => (
                    <button
                      key={frac}
                      type="button"
                      onClick={() => applyDiscountPreset(frac)}
                      style={{
                        height: 25,
                        padding: '0 9px',
                        borderRadius: 999,
                        backgroundColor: '#F3F3F0',
                        border: '1px solid #E2E2DD',
                        fontSize: 11,
                        fontWeight: 700,
                        color: '#111111',
                        cursor: 'pointer'
                      }}
                    >
                      -{Math.round(frac * 100)}%
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === 'cancel' && (
              <div>
                <label className="sav3-field-label">Notice Served Date</label>
                <input
                  type="date"
                  value={noticeDate}
                  onChange={(e) => setNoticeDate(e.target.value)}
                  className="sav3-field-input"
                  required
                />
              </div>
            )}

            <div>
              <label className="sav3-field-label">Audit Trail Note</label>
              <input
                type="text"
                placeholder="e.g. Downsized tier by 15 seats and locked 12% renewal rebate"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                className="sav3-field-input"
              />
            </div>

            {/* Dark Live Savings & Goal Impact Preview */}
            <div
              style={{
                backgroundColor: '#141518',
                color: '#FFFFFF',
                borderRadius: 18,
                padding: '14px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.56)', fontWeight: 600 }}>
                    Annualized Capital Preserved
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#C8F031', letterSpacing: '-0.025em', marginTop: 2 }}>
                    +{format(previewStats.deltaSaved)}/yr
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.56)', fontWeight: 600 }}>
                    Annual Goal Impact
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#FFFFFF', marginTop: 3 }}>
                    {previewStats.oldPct}% → <span style={{ color: '#C8F031' }}>{previewStats.newPct}%</span>
                  </div>
                </div>
              </div>

              <div style={{ height: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.min(100, previewStats.newPct)}%`,
                    height: '100%',
                    borderRadius: 999,
                    backgroundColor: '#C8F031',
                    transition: 'width 260ms ease'
                  }}
                />
              </div>
            </div>

            {errorMsg && (
              <div style={{ fontSize: 12, fontWeight: 600, color: '#E11D48' }}>
                {errorMsg}
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <button type="button" onClick={onClose} className="sav3-pill-btn is-light" style={{ height: 40, padding: '0 16px' }}>
                Cancel
              </button>
              <button type="submit" className="sav3-pill-btn is-lime" style={{ height: 40, padding: '0 18px', fontWeight: 800 }}>
                <Check size={15} strokeWidth={2.6} />
                <span>Confirm & Credit Savings</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}

export function SavingsGoalsModal({ goals, onSave, onClose }) {
  const { format } = useCurrency();
  const [annualTarget, setAnnualTarget] = useState(String(goals?.annualTarget || 140000));
  const [subGoals, setSubGoals] = useState(() =>
    (goals?.subGoals || []).map(g => ({ ...g, target: String(g.target) }))
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubChange = (id, field, value) => {
    setSubGoals(prev => prev.map(g => (g.id === id ? { ...g, [field]: value } : g)));
  };

  const handleAddSubGoal = () => {
    if (subGoals.length >= 5) return;
    setSubGoals(prev => [
      ...prev,
      {
        id: `goal_${Date.now()}`,
        title: 'Telecom & Cloud Benchmark',
        category: 'Telecom',
        target: '20000',
        color: '#84CC16'
      }
    ]);
    haptics.impactLight();
  };

  const handleDeleteSubGoal = (id) => {
    setSubGoals(prev => prev.filter(g => g.id !== id));
    haptics.impactLight();
  };

  const handleResetDefaults = () => {
    setAnnualTarget('140000');
    setSubGoals([
      { id: 'goal_saas', title: 'SaaS', category: 'SaaS', target: '70000', color: '#84CC16' },
      { id: 'goal_retainer', title: 'Retainers', category: 'Vendor Retainer', target: '35000', color: '#111111' },
      { id: 'goal_infra', title: 'Infra & Lease', category: 'InfraMix', target: '35000', color: '#0284C7' }
    ]);
    haptics.impactLight();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanedAnnual = Math.max(5000, Number(annualTarget) || 140000);
    const cleanedSub = subGoals
      .filter(g => g.title.trim())
      .map(g => ({
        ...g,
        title: g.title.trim(),
        target: Math.max(1000, Number(g.target) || 15000)
      }));

    onSave({
      annualTarget: cleanedAnnual,
      subGoals: cleanedSub
    });
    haptics.notificationSuccess();
    onClose();
  };

  return createPortal(
    <div className="sav3-modal-backdrop" onClick={onClose}>
      <div
        className="sav3-modal-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Configure savings targets"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                backgroundColor: '#111111',
                color: '#C8F031',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Target size={18} />
            </span>
            <div>
              <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: '#111111' }}>
                Configure Savings Goals
              </h3>
              <p style={{ fontSize: 12, color: '#767672', margin: 0 }}>
                Customize your annual target, roadmap milestones & category tracks
              </p>
            </div>
          </div>

          <button type="button" onClick={onClose} className="sav3-icon-circle" aria-label="Close modal">
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label className="sav3-field-label">
              Annual Savings Target (USD) · Current preview: {format(Number(annualTarget) || 0)}
            </label>
            <input
              type="number"
              min="5000"
              step="1000"
              value={annualTarget}
              onChange={(e) => setAnnualTarget(e.target.value)}
              className="sav3-field-input"
              required
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              {[100000, 140000, 180000, 250000].map(preset => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setAnnualTarget(String(preset));
                    haptics.selectionChanged();
                  }}
                  style={{
                    height: 25,
                    padding: '0 10px',
                    borderRadius: 999,
                    backgroundColor: Number(annualTarget) === preset ? '#111111' : '#F3F3F0',
                    color: Number(annualTarget) === preset ? '#C8F031' : '#111111',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  ${(preset / 1000).toFixed(0)}k
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span className="sav3-field-label" style={{ marginBottom: 0 }}>
                Category / Initiative Sub-Goals ({subGoals.length}/5)
              </span>
              {subGoals.length < 5 && (
                <button
                  type="button"
                  onClick={handleAddSubGoal}
                  className="sav3-pill-btn is-light"
                  style={{ height: 28, fontSize: 11.5, padding: '0 10px' }}
                >
                  <Plus size={12} />
                  <span>Add Track</span>
                </button>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {subGoals.map(sub => (
                <div
                  key={sub.id}
                  style={{
                    backgroundColor: '#F6F6F4',
                    borderRadius: 14,
                    padding: 10,
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1.1fr) 92px 30px',
                    gap: 8,
                    alignItems: 'center'
                  }}
                >
                  <input
                    type="text"
                    value={sub.title}
                    onChange={(e) => handleSubChange(sub.id, 'title', e.target.value)}
                    placeholder="Goal name"
                    className="sav3-field-input"
                    style={{ height: 36, fontSize: 12.5, backgroundColor: '#FFFFFF' }}
                    required
                  />

                  <select
                    value={sub.category}
                    onChange={(e) => handleSubChange(sub.id, 'category', e.target.value)}
                    className="sav3-field-input"
                    style={{ height: 36, fontSize: 12, backgroundColor: '#FFFFFF', padding: '0 8px' }}
                  >
                    {CATEGORY_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    min="1000"
                    step="500"
                    value={sub.target}
                    onChange={(e) => handleSubChange(sub.id, 'target', e.target.value)}
                    className="sav3-field-input"
                    style={{ height: 36, fontSize: 12.5, backgroundColor: '#FFFFFF', padding: '0 8px' }}
                    required
                  />

                  <button
                    type="button"
                    onClick={() => handleDeleteSubGoal(sub.id)}
                    aria-label="Remove sub-goal"
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 8,
                      color: '#8A8A86',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
            <button
              type="button"
              onClick={handleResetDefaults}
              style={{ fontSize: 12, fontWeight: 600, color: '#767672', textDecoration: 'underline' }}
            >
              Reset defaults
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button type="button" onClick={onClose} className="sav3-pill-btn is-light" style={{ height: 40, padding: '0 16px' }}>
                Cancel
              </button>
              <button type="submit" className="sav3-pill-btn is-dark" style={{ height: 40, padding: '0 18px' }}>
                <Sparkles size={14} color="#C8F031" />
                <span>Save Targets</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
