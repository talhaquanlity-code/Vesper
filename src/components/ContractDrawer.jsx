import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Copy, ArrowLeft, UploadCloud, FileText, Trash2, ExternalLink, Paperclip, Pencil } from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useAuth } from '../store/authContext.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { parseUTCDate } from '../engine/dateUtils.js';
import { rollForward, annualizedValue } from '../engine/calculations.js';
import { StatusBadge } from './StatusBadge.jsx';
import { spring, ease, prefersReducedMotion } from '../lib/motion/tokens.js';
import { stopSmoothScroll, startSmoothScroll } from '../utils/smoothScroll.js';
import { haptics } from '../utils/haptics.js';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatShortDate(dateStr) {
  const d = parseUTCDate(dateStr);
  if (!d) return dateStr || '—';
  return `${d.getUTCDate()} ${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function ContractDrawer() {
  const {
    activeContract,
    activeContractHistory,
    closeSideSheet,
    today,
    resolveRenew,
    resolveRenegotiate,
    resolveCancel,
    updateContract
  } = useRadar();

  // 'view' | 'edit' | 'renew' | 'renegotiate' | 'cancel'
  const [resolveMode, setResolveMode] = useState('view');
  const [editForm, setEditForm] = useState({
    owner_name: '',
    owner_email: '',
    cost_amount: '',
    billing_cycle: 'Annual',
    notice_period_days: 30,
    end_date: '',
    cancellation_instructions: '',
    notes: ''
  });
  const [newCostInput, setNewCostInput] = useState('');
  const [renegotiateReason, setRenegotiateReason] = useState('');
  const [cancelDateInput, setCancelDateInput] = useState(today);
  const [cancelNoteInput, setCancelNoteInput] = useState('');
  const [copiedInstructions, setCopiedInstructions] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const isReduced = prefersReducedMotion();
  const { format, symbol } = useCurrency();
  const { canViewNumbers } = useAuth();
  const displayAmt = (val) => (canViewNumbers ? format(val) : `${symbol}••••`);

  // Lenis control & ESC handler
  useEffect(() => {
    if (activeContract) {
      stopSmoothScroll();
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
          handleClose();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        window.removeEventListener('keydown', handleKeyDown);
        startSmoothScroll();
      };
    } else {
      startSmoothScroll();
    }
  }, [activeContract]);

  if (!activeContract) return null;

  const annualVal = Math.round(activeContract.annualized_value || 0);
  const monthlyVal = Math.round(activeContract.monthly_equivalent || 0);
  const rolled = rollForward(activeContract.start_date, activeContract.end_date);

  const handleClose = () => {
    setResolveMode('view');
    setIsSuccess(false);
    closeSideSheet();
  };

  const handleCopy = () => {
    if (activeContract.cancellation_instructions) {
      navigator.clipboard.writeText(activeContract.cancellation_instructions);
      setCopiedInstructions(true);
      setTimeout(() => setCopiedInstructions(false), 2000);
      haptics.impactLight();
    }
  };

  const handleTriggerSuccess = (callback) => {
    setIsSuccess(true);
    haptics.notificationSuccess();
    callback();
    setTimeout(() => {
      handleClose();
    }, 700);
  };

  const handleConfirmRenew = () => {
    handleTriggerSuccess(() => {
      resolveRenew(activeContract.id);
    });
  };

  const handleConfirmRenegotiate = (e) => {
    e?.preventDefault();
    const cost = Number(newCostInput);
    if (isNaN(cost) || cost <= 0) return;
    handleTriggerSuccess(() => {
      resolveRenegotiate(activeContract.id, {
        newCostAmount: cost,
        reasonNote: renegotiateReason.trim()
      });
    });
  };

  const handleConfirmCancel = (e) => {
    e?.preventDefault();
    handleTriggerSuccess(() => {
      resolveCancel(activeContract.id, {
        noticeSentDate: cancelDateInput,
        note: cancelNoteInput.trim()
      });
    });
  };

  // Drag-to-dismiss for mobile bottom sheet (> 140px or velocity > 600)
  const handleDragEnd = (event, info) => {
    if (info.offset.y > 140 || info.velocity.y > 600) {
      handleClose();
    }
  };

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <div
      className="drawer-backdrop"
      onClick={handleClose}
    >
      <motion.aside
        data-lenis-prevent="true"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Agreement Record for ${activeContract.vendor_name}`}
        drag={isMobile ? 'y' : false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.1, bottom: 0.8 }}
        onDragEnd={handleDragEnd}
        initial={isMobile ? { y: '100%' } : { x: '100%' }}
        animate={isMobile ? { y: 0 } : { x: 0 }}
        exit={isMobile ? { y: '100%' } : { x: '100%' }}
        transition={spring.gentle}
        className="vesper-drawer-panel"
      >
        {/* Mobile Grab Handle */}
        {isMobile && (
          <div className="drawer-grab-handle-wrap">
            <div className="drawer-grab-handle" />
          </div>
        )}

        {/* Drawer Header */}
        <div className="drawer-header">
          <div className="drawer-header-top">
            <span className="drawer-top-label label-caps">
              CONTRACT RECORD
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {resolveMode === 'view' && (
                <button
                  type="button"
                  className="icon-btn-soft drawer-close-btn"
                  onClick={() => {
                    setEditForm({
                      owner_name: activeContract.owner_name || '',
                      owner_email: activeContract.owner_email || '',
                      cost_amount: String(activeContract.cost_amount ?? ''),
                      billing_cycle: activeContract.billing_cycle || 'Annual',
                      notice_period_days: activeContract.notice_period_days ?? 30,
                      end_date: activeContract.end_date || '',
                      cancellation_instructions: activeContract.cancellation_instructions || '',
                      notes: activeContract.notes || ''
                    });
                    setResolveMode('edit');
                  }}
                  aria-label="Edit contract"
                  title="Edit contract"
                >
                  <Pencil size={14} strokeWidth={1.7} />
                </button>
              )}
              <button
                type="button"
                className="icon-btn-soft drawer-close-btn"
                onClick={handleClose}
                aria-label="Close drawer"
              >
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <h2 className="drawer-vendor-title">
            {activeContract.vendor_name}
          </h2>

          <div className="drawer-subtitle-row">
            <span className="drawer-contract-sub">
              {activeContract.contract_name || activeContract.category} &middot; {activeContract.category}
            </span>
            <StatusBadge status={activeContract.urgency_tier?.toLowerCase() || 'safe'} />
          </div>
        </div>

        {/* Content Body */}
        <div className="drawer-content-body">
          {resolveMode === 'edit' ? (
            <form
              id="drawer-edit-form"
              onSubmit={(e) => {
                e.preventDefault();
                updateContract(activeContract.id, {
                  owner_name: editForm.owner_name.trim() || activeContract.owner_name,
                  owner_email: editForm.owner_email.trim(),
                  cost_amount: Number(editForm.cost_amount) || activeContract.cost_amount,
                  billing_cycle: editForm.billing_cycle,
                  notice_period_days: Number(editForm.notice_period_days) || activeContract.notice_period_days,
                  end_date: editForm.end_date || activeContract.end_date,
                  cancellation_instructions: editForm.cancellation_instructions,
                  notes: editForm.notes
                });
                haptics.notificationSuccess();
                setResolveMode('view');
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="input-label label-caps">Owner Name</label>
                  <div className="input-well">
                    <input
                      type="text"
                      value={editForm.owner_name}
                      onChange={(e) => setEditForm(f => ({ ...f, owner_name: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="input-label label-caps">Owner Email</label>
                  <div className="input-well">
                    <input
                      type="email"
                      value={editForm.owner_email}
                      onChange={(e) => setEditForm(f => ({ ...f, owner_email: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="input-label label-caps">Cost Amount</label>
                  <div className="input-well">
                    <input
                      type="number"
                      min="1"
                      value={editForm.cost_amount}
                      onChange={(e) => setEditForm(f => ({ ...f, cost_amount: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="input-label label-caps">Billing Cycle</label>
                  <div className="input-well">
                    <select
                      value={editForm.billing_cycle}
                      onChange={(e) => setEditForm(f => ({ ...f, billing_cycle: e.target.value }))}
                      style={{ width: '100%', background: 'transparent', border: 'none', color: 'inherit', fontSize: 13 }}
                    >
                      <option value="Annual">Annual</option>
                      <option value="Quarterly">Quarterly</option>
                      <option value="Monthly">Monthly</option>
                    </select>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="input-label label-caps">Notice Period (Days)</label>
                  <div className="input-well">
                    <input
                      type="number"
                      min="0"
                      value={editForm.notice_period_days}
                      onChange={(e) => setEditForm(f => ({ ...f, notice_period_days: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="input-label label-caps">Contract End Date</label>
                  <div className="input-well">
                    <input
                      type="date"
                      value={editForm.end_date}
                      onChange={(e) => setEditForm(f => ({ ...f, end_date: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="input-label label-caps">Cancellation Instructions</label>
                <div className="input-well">
                  <textarea
                    rows={3}
                    value={editForm.cancellation_instructions}
                    onChange={(e) => setEditForm(f => ({ ...f, cancellation_instructions: e.target.value }))}
                    style={{ width: '100%', background: 'transparent', border: 'none', color: 'inherit', fontSize: 12.5, resize: 'vertical' }}
                  />
                </div>
              </div>

              <div>
                <label className="input-label label-caps">Notes</label>
                <div className="input-well">
                  <textarea
                    rows={2}
                    value={editForm.notes}
                    onChange={(e) => setEditForm(f => ({ ...f, notes: e.target.value }))}
                    style={{ width: '100%', background: 'transparent', border: 'none', color: 'inherit', fontSize: 12.5, resize: 'vertical' }}
                  />
                </div>
              </div>
            </form>
          ) : resolveMode === 'view' ? (
            <>
              {/* 1. Key Facts Block on --surface-2 (12px radius) */}
              <div className="drawer-key-facts-well">
                <div className="fact-item">
                  <span className="fact-label label-caps">LAST DAY TO ACT</span>
                  <span className="fact-value font-mono">{formatShortDate(activeContract.drop_dead_date)}</span>
                </div>

                <div className="fact-item">
                  <span className="fact-label label-caps">DAYS LEFT</span>
                  <span className="fact-value font-mono">
                    {activeContract.days_until_notice < 0
                      ? `${Math.abs(activeContract.days_until_notice)}d ago`
                      : activeContract.days_until_notice === 0
                      ? 'Today'
                      : `${activeContract.days_until_notice} days`}
                  </span>
                </div>

                <div className="fact-item">
                  <span className="fact-label label-caps">ANNUAL VALUE</span>
                  <span className="fact-value font-mono">{displayAmt(activeContract.annualized_value || annualVal)}</span>
                </div>

                <div className="fact-item">
                  <span className="fact-label label-caps">MONTHLY EQUIVALENT</span>
                  <span className="fact-value font-mono">{displayAmt((activeContract.annualized_value || annualVal) / 12)}/mo</span>
                </div>

                <div className="fact-item">
                  <span className="fact-label label-caps">OWNER</span>
                  <span className="fact-value">{activeContract.owner_name}</span>
                </div>

                <div className="fact-item">
                  <span className="fact-label label-caps">BILLING CYCLE</span>
                  <span className="fact-value">{activeContract.billing_cycle || 'Annual'}</span>
                </div>
              </div>

              {/* 2. Cancellation Instructions */}
              <div className="drawer-section">
                <div className="section-header-between">
                  <span className="section-title">Cancellation terms</span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="copy-terms-btn"
                  >
                    <Copy size={13} strokeWidth={1.5} />
                    <span>{copiedInstructions ? 'Copied' : 'Copy terms'}</span>
                  </button>
                </div>
                <div className="instructions-well">
                  {activeContract.cancellation_instructions || 'No cancellation instructions recorded.'}
                </div>
              </div>

              {/* 3. Document Reference & Attachment */}
              <div className="drawer-section">
                <span className="section-title">Contract Document</span>
                {activeContract.document_attachment ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                      borderRadius: 12,
                      backgroundColor: 'var(--surface-2)',
                      border: '1px solid var(--card-border)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 8,
                          backgroundColor: 'rgba(201, 243, 29, 0.2)',
                          color: 'var(--lime-text)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        <FileText size={17} />
                      </div>
                      <div style={{ minWidth: 0, overflow: 'hidden' }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {activeContract.document_attachment.name}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--ink-3)' }}>
                          {(activeContract.document_attachment.size / 1024).toFixed(0)} KB &middot; Attached document
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => {
                          const w = window.open('');
                          w.document.write(`<iframe src="${activeContract.document_attachment.dataUrl}" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>`);
                        }}
                        className="btn-secondary"
                        style={{ height: 30, padding: '0 10px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        title="View document"
                      >
                        <ExternalLink size={12} />
                        <span>View</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => updateContract(activeContract.id, { document_attachment: null })}
                        style={{
                          padding: 6,
                          borderRadius: 8,
                          background: 'none',
                          border: 'none',
                          color: 'var(--critical, #DC2626)',
                          cursor: 'pointer'
                        }}
                        title="Remove attachment"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <input
                      type="file"
                      id="contract-drawer-file"
                      accept=".pdf,image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 2 * 1024 * 1024) {
                          alert('File size exceeds the 2MB limit.');
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = () => {
                          updateContract(activeContract.id, {
                            document_attachment: {
                              name: file.name,
                              size: file.size,
                              type: file.type,
                              dataUrl: reader.result
                            }
                          });
                          haptics.notificationSuccess();
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                    <label
                      htmlFor="contract-drawer-file"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        height: 42,
                        padding: '0 16px',
                        borderRadius: 10,
                        border: '1px dashed var(--card-border)',
                        backgroundColor: 'var(--surface-1)',
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--ink-2)',
                        transition: 'all 140ms ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'var(--lime)';
                        e.currentTarget.style.backgroundColor = 'var(--surface-2)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'var(--card-border)';
                        e.currentTarget.style.backgroundColor = 'var(--surface-1)';
                      }}
                    >
                      <UploadCloud size={16} style={{ color: 'var(--ink-3)' }} />
                      <span>Attach signed contract agreement (max 2MB)</span>
                    </label>
                  </div>
                )}

                {activeContract.document_reference && (
                  <div className="document-reference-well font-mono" style={{ marginTop: 8 }}>
                    {activeContract.document_reference}
                  </div>
                )}
              </div>

              {/* 4. Notes */}
              {activeContract.notes && (
                <div className="drawer-section">
                  <span className="section-title">Notes</span>
                  <div className="notes-well">
                    {activeContract.notes}
                  </div>
                </div>
              )}

              {/* 5. History Timeline */}
              {activeContractHistory?.length > 0 && (
                <div className="drawer-section">
                  <span className="section-title">Decision & Resolution History</span>
                  <div className="audit-timeline" style={{ position: 'relative', marginTop: 12 }}>
                    {activeContractHistory.map((item, idx) => {
                      const act = (item.action || item.decision_type || 'Update').toLowerCase();
                      let dotBg = 'var(--ink-3)';
                      let badgeBg = 'var(--surface-3)';
                      let badgeText = 'var(--ink)';

                      if (act.includes('cancel')) {
                        dotBg = '#10B981';
                        badgeBg = 'rgba(16, 185, 129, 0.15)';
                        badgeText = '#065F46';
                      } else if (act.includes('renegotiat')) {
                        dotBg = '#0284C7';
                        badgeBg = 'rgba(14, 165, 233, 0.15)';
                        badgeText = '#0369A1';
                      } else if (act.includes('renew')) {
                        dotBg = '#6366F1';
                        badgeBg = 'rgba(99, 102, 241, 0.15)';
                        badgeText = '#4338CA';
                      }

                      return (
                        <div key={item.id || idx} className="audit-step" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                          <div
                            className="audit-dot"
                            style={{
                              width: 9,
                              height: 9,
                              borderRadius: '50%',
                              backgroundColor: dotBg,
                              marginTop: 5,
                              flexShrink: 0
                            }}
                          />
                          <div className="audit-content" style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  padding: '2px 8px',
                                  borderRadius: 'var(--radius-pill)',
                                  backgroundColor: badgeBg,
                                  color: badgeText
                                }}
                              >
                                {item.action || item.decision_type || 'Update'}
                              </span>
                              <span style={{ fontSize: 11, color: 'var(--ink-3)' }} className="tabular">
                                {formatShortDate(item.date || item.decision_date || item.timestamp)}
                              </span>
                            </div>
                            {item.note || item.notes ? (
                              <div style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.4, marginTop: 2 }}>
                                {item.note || item.notes}
                              </div>
                            ) : null}
                            {item.savingsDelta > 0 && (
                              <div style={{ fontSize: 12, fontWeight: 700, color: '#16A34A', marginTop: 2 }} className="tabular">
                                +{format(item.savingsDelta)} saved
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* --- RESOLVE FLOW: Shared-axis comparison (Renew / Renegotiate / Cancel) --- */
            <motion.div
              key={resolveMode}
              initial={isReduced ? false : { opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.28, ease: ease.out }}
              className="resolve-flow-container"
            >
              <div className="resolve-header-bar">
                <button
                  type="button"
                  onClick={() => setResolveMode('view')}
                  className="icon-btn-soft back-btn"
                  aria-label="Back to details"
                >
                  <ArrowLeft size={15} strokeWidth={1.5} />
                </button>
                <span className="resolve-title">
                  {resolveMode} Agreement
                </span>
              </div>

              {/* RENEW MODE */}
              {resolveMode === 'renew' && (
                <div className="resolve-body">
                  <div className="before-after-well">
                    <div className="before-after-title label-caps">BEFORE & AFTER COMPARISON</div>
                    <div className="before-after-grid">
                      <div>
                        <div className="ba-label label-caps">Current End Date</div>
                        <div className="ba-val font-mono" style={{ color: 'var(--ink-3)' }}>{formatShortDate(activeContract.end_date)}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div className="ba-label label-caps">New Rolled End Date</div>
                        <div className="ba-val font-mono" style={{ color: 'var(--ink)' }}>{formatShortDate(rolled.newEndDate)}</div>
                      </div>
                    </div>
                  </div>
                  <p className="resolve-explainer">
                    Rolls contract forward by one cycle period. The drop-dead date will re-anchor to the new end date.
                  </p>
                </div>
              )}

              {/* RENEGOTIATE MODE */}
              {resolveMode === 'renegotiate' && (
                <form onSubmit={handleConfirmRenegotiate} className="resolve-form">
                  <div>
                    <label className="input-label label-caps">
                      NEW COST AMOUNT ($)
                    </label>
                    <div className="input-well">
                      <input
                        type="number"
                        step="any"
                        required
                        value={newCostInput}
                        onChange={(e) => setNewCostInput(e.target.value)}
                        placeholder="Enter negotiated amount…"
                        className="font-mono"
                      />
                    </div>
                  </div>

                  {newCostInput && !isNaN(Number(newCostInput)) && (
                    <div className="renegotiate-impact-well">
                      <div className="impact-row">
                        <span className="impact-label">New Annualised Spend:</span>
                        <span className="impact-val font-mono">
                          {format(annualizedValue(Number(newCostInput), activeContract.billing_cycle))}
                        </span>
                      </div>
                      {Number(newCostInput) < activeContract.cost_amount && (
                        <div className="savings-highlight font-mono">
                          Estimated Annual Savings: {format(annualVal - annualizedValue(Number(newCostInput), activeContract.billing_cycle))}
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="input-label label-caps">
                      NOTES / NEGOTIATION CONTEXT
                    </label>
                    <div className="input-well">
                      <input
                        type="text"
                        value={renegotiateReason}
                        onChange={(e) => setRenegotiateReason(e.target.value)}
                        placeholder="e.g. 15% discount for 2-year commit"
                      />
                    </div>
                  </div>
                </form>
              )}

              {/* CANCEL MODE */}
              {resolveMode === 'cancel' && (
                <form onSubmit={handleConfirmCancel} className="resolve-form">
                  <div>
                    <label className="input-label label-caps">
                      NOTICE SENT DATE
                    </label>
                    <div className="input-well">
                      <input
                        type="date"
                        required
                        value={cancelDateInput}
                        onChange={(e) => setCancelDateInput(e.target.value)}
                        className="font-mono"
                      />
                    </div>
                  </div>

                  <div className="cancel-impact-well">
                    <div className="impact-label label-caps">
                      TOTAL SPEND AVOIDED:
                    </div>
                    <div className="cancel-amount-stat font-mono">
                      {format(annualVal)}
                    </div>
                    <div className="cancel-subtext">
                      Logs an immediate cancellation entry into immutable savings ledger.
                    </div>
                  </div>

                  <div>
                    <label className="input-label label-caps">
                      REASON / REFERENCE
                    </label>
                    <div className="input-well">
                      <input
                        type="text"
                        value={cancelNoteInput}
                        onChange={(e) => setCancelNoteInput(e.target.value)}
                        placeholder="e.g. Migrated to internal tool, ticket #4810"
                      />
                    </div>
                  </div>
                </form>
              )}
            </motion.div>
          )}
        </div>

        {/* Sticky Action Footer */}
        <div className="drawer-footer-bar">
          {resolveMode === 'view' ? (
            <div className="footer-button-row">
              <motion.button
                type="button"
                onClick={() => setResolveMode('renew')}
                className="btn-drawer-action"
                whileTap={{ scale: 0.96 }}
                transition={spring.snappy}
              >
                Renew
              </motion.button>
              <motion.button
                type="button"
                onClick={() => {
                  setNewCostInput(String(activeContract.cost_amount));
                  setResolveMode('renegotiate');
                }}
                className="btn-drawer-action"
                whileTap={{ scale: 0.96 }}
                transition={spring.snappy}
              >
                Renegotiate
              </motion.button>
              <motion.button
                type="button"
                onClick={() => {
                  setCancelDateInput(today);
                  setResolveMode('cancel');
                }}
                className="btn-drawer-cancel"
                whileTap={{ scale: 0.96 }}
                transition={spring.snappy}
              >
                Cancel contract
              </motion.button>
            </div>
          ) : resolveMode === 'edit' ? (
            <div className="footer-confirm-row">
              <button
                type="button"
                onClick={() => setResolveMode('view')}
                className="btn-drawer-back"
              >
                Discard
              </button>
              <button
                type="submit"
                form="drawer-edit-form"
                className="btn-confirm-action"
              >
                Save changes
              </button>
            </div>
          ) : (
            <div className="footer-confirm-row">
              <button
                type="button"
                onClick={() => setResolveMode('view')}
                className="btn-drawer-back"
              >
                Back
              </button>

              <motion.button
                type="button"
                onClick={
                  resolveMode === 'renew'
                    ? handleConfirmRenew
                    : resolveMode === 'renegotiate'
                    ? handleConfirmRenegotiate
                    : handleConfirmCancel
                }
                className={`btn-confirm-action ${isSuccess ? 'success-circle' : ''}`}
                animate={isSuccess ? { width: 44, height: 44, borderRadius: 22, padding: 0 } : {}}
                transition={spring.bounce}
              >
                {isSuccess ? (
                  <motion.svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                    <motion.path
                      d="M 5 13 L 9 17 L 19 7"
                      stroke="var(--canvas)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </motion.svg>
                ) : (
                  <span>Confirm {resolveMode}</span>
                )}
              </motion.button>
            </div>
          )}
        </div>
      </motion.aside>
    </div>
  );
}
