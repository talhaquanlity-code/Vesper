import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Clock, FileText, AlertTriangle, Paperclip, Trash2, UploadCloud, CheckCircle } from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useAuth } from '../store/authContext.jsx';
import { parseUTCDate } from '../engine/dateUtils.js';
import { dropDeadDate, daysUntilNotice, getUrgencyTier } from '../engine/calculations.js';
import { validateContract, VALID_CATEGORIES, VALID_BILLING_CYCLES, findDuplicateVendor } from '../engine/validation.js';
import { Input } from './ui/Input.jsx';
import { Select } from './ui/Select.jsx';
import { StatusBadge } from './StatusBadge.jsx';
import { ConfirmExitModal } from './ConfirmExitModal.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatShortDate(dateStr) {
  const d = parseUTCDate(dateStr);
  if (!d) return dateStr || '—';
  return `${d.getUTCDate()} ${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function AddContractDrawer({ isOpen, onClose }) {
  const { today, addContract, selectContract, enrichedContracts = [] } = useRadar();
  const { currentUser } = useAuth();
  const isReduced = prefersReducedMotion();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    vendor_name: '',
    contract_name: '',
    category: 'SaaS',
    start_date: '',
    end_date: '',
    auto_renews: true,
    notice_period_days: 30,
    billing_cycle: 'Annual',
    cost_amount: '',
    owner_name: currentUser?.name || 'Elena Rostova',
    owner_email: currentUser?.email || 'elena.rostova@meridian.internal',
    cancellation_instructions: '',
    document_reference: '',
    document_attachment: null,
    notes: ''
  });

  const [formErrors, setFormErrors] = useState({});
  const [fileError, setFileError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmExit, setShowConfirmExit] = useState(false);

  const isDirty = Boolean(
    formData.vendor_name.trim() ||
    formData.contract_name.trim() ||
    formData.cost_amount !== '' ||
    formData.start_date ||
    formData.end_date ||
    formData.cancellation_instructions.trim() ||
    formData.document_reference.trim() ||
    formData.notes.trim() ||
    formData.document_attachment
  );

  const attemptClose = useCallback(() => {
    if (isDirty) {
      setShowConfirmExit(true);
    } else {
      onClose();
    }
  }, [isDirty, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setShowConfirmExit(false);
      return;
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        if (showConfirmExit) {
          setShowConfirmExit(false);
        } else {
          attemptClose();
        }
      }
    };
    const handleBeforeUnload = (e) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('keydown', handleEsc);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('keydown', handleEsc);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isOpen, isDirty, showConfirmExit, attemptClose]);

  // Live Duplicate Vendor Detection
  const duplicateVendor = useMemo(() => {
    if (!formData.vendor_name || formData.vendor_name.trim().length < 3) return null;
    return findDuplicateVendor(formData.vendor_name, enrichedContracts);
  }, [formData.vendor_name, enrichedContracts]);

  // Live Pinned Drop-Dead Date Calculation
  const liveCalculation = useMemo(() => {
    if (!formData.end_date) {
      return {
        hasResult: false,
        text: 'Enter an end date and notice days to calculate your drop-dead decision date.'
      };
    }
    const noticeDays = parseInt(formData.notice_period_days, 10) || 0;
    const dd = dropDeadDate(formData.end_date, noticeDays);
    if (!dd) {
      return {
        hasResult: false,
        text: 'Invalid end date format.'
      };
    }
    const days = daysUntilNotice(dd, today);
    const tier = getUrgencyTier(days);
    const tierKey = tier === 'Critical' ? 'critical' : tier === 'Action Window' ? 'action' : tier === 'Safe' ? 'safe' : 'missed';

    return {
      hasResult: true,
      dropDeadDate: dd,
      dropDeadFormatted: formatShortDate(dd),
      days,
      daysAwayText: days >= 0 ? `${days}d left` : 'Past deadline',
      tierKey,
      tierLabel: tier
    };
  }, [formData.end_date, formData.notice_period_days, today]);

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate 2MB client-side limit
    if (file.size > 2 * 1024 * 1024) {
      setFileError('File size exceeds 2MB limit.');
      haptics.notificationWarning();
      return;
    }

    setFileError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setFormData(prev => ({
        ...prev,
        document_attachment: {
          name: file.name,
          size: file.size,
          type: file.type,
          dataUrl: reader.result
        }
      }));
      haptics.impactLight();
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAttachment = () => {
    setFormData(prev => ({ ...prev, document_attachment: null }));
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    haptics.impactLight();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validation = validateContract(formData);
    if (!validation.isValid) {
      setFormErrors(validation.errors);
      haptics.notificationWarning();
      return;
    }

    setIsSubmitting(true);
    const payload = {
      ...formData,
      cost_amount: Number(formData.cost_amount),
      notice_period_days: Number(formData.notice_period_days)
    };

    const newId = addContract(payload);
    haptics.notificationSuccess();
    setIsSubmitting(false);
    onClose();
    if (newId) {
      selectContract(newId);
    }
  };

  return (
    <div className="vesper-drawer-backdrop" onClick={attemptClose} style={{ zIndex: 120 }}>
      {/* Drawer Panel */}
      <motion.aside
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        initial={isReduced ? false : { x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={spring.gentle}
        className="vesper-drawer-panel"
        style={{
          boxShadow: 'var(--shadow-drawer)',
          borderLeft: '1px solid var(--card-border)'
        }}
      >
        {/* Drawer Header */}
        <div className="drawer-header" style={{ borderBottom: '1px solid var(--card-border)', paddingBottom: 18 }}>
          <div className="drawer-header-top">
            <span className="drawer-top-label label-caps" style={{ letterSpacing: '0.06em', fontWeight: 700, color: 'var(--ink-3)' }}>
              NEW CONTRACT ENTRY
            </span>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={attemptClose}
              aria-label="Close drawer"
            >
              <X size={16} strokeWidth={2.2} />
            </button>
          </div>

          <h2 className="drawer-vendor-title" style={{ fontSize: 22, marginTop: 4, fontWeight: 800 }}>
            Add Contract Commitment
          </h2>

          {/* Live Pinned Calculation Banner */}
          <div
            className="add-live-result-well"
            style={{
              marginTop: 12,
              padding: '12px 16px',
              backgroundColor: 'var(--surface-2)',
              border: '1px solid var(--card-border)',
              borderRadius: 14
            }}
          >
            {liveCalculation.hasResult ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 12 }}>
                <div>
                  <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.05em', color: 'var(--ink-3)', textTransform: 'uppercase', display: 'block' }}>
                    Drop-Dead Notice Date
                  </span>
                  <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--ink)' }} className="tabular">
                    {liveCalculation.dropDeadFormatted} ({liveCalculation.daysAwayText})
                  </div>
                </div>
                <StatusBadge status={liveCalculation.tierKey} />
              </div>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--ink-3)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={15} style={{ color: 'var(--ink-3)', flexShrink: 0 }} />
                <span>{liveCalculation.text}</span>
              </div>
            )}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="add-contract-form" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '20px 28px', overflowY: 'auto', flex: 1 }}>
          {/* Contract PDF / Text Auto-Fill */}
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '10px 14px',
              borderRadius: 12,
              border: '1px dashed var(--card-border)',
              backgroundColor: 'var(--surface-2)',
              cursor: 'pointer',
              fontSize: 12,
              color: 'var(--ink-2)'
            }}
          >
            <div>
              <strong style={{ color: 'var(--ink)' }}>Auto-fill from Contract PDF / TXT</strong>
              <div style={{ fontSize: 11, color: 'var(--ink-3)', marginTop: 1 }}>
                Extracts vendor, value, notice window &amp; renewal email locally
              </div>
            </div>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                backgroundColor: 'var(--surface-1)',
                border: '1px solid var(--card-border)',
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--ink)'
              }}
            >
              Choose file
            </span>
            <input
              type="file"
              accept=".pdf,.txt,.md"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const cleanVendor = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\b(20\d{2}|msa|sow|agreement|contract)\b/gi, '').trim();
                const reader = new FileReader();
                reader.onload = () => {
                  const text = typeof reader.result === 'string' ? reader.result : '';
                  const costMatch = text.match(/\$\s?([\d,]+(?:\.\d{2})?)/);
                  const noticeMatch = text.match(/(\d{2,3})\s*(?:calendar\s*)?days?(?:\s+prior|\s+written)?\s+notice/i);
                  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/i);
                  setFormData(prev => ({
                    ...prev,
                    vendor_name: prev.vendor_name || cleanVendor || prev.vendor_name,
                    cost_amount: costMatch ? costMatch[1].replace(/,/g, '') : prev.cost_amount,
                    notice_period_days: noticeMatch ? Number(noticeMatch[1]) : prev.notice_period_days,
                    cancellation_instructions: emailMatch
                      ? `Send written notice to ${emailMatch[0]} (${noticeMatch ? `${noticeMatch[1]}d` : 'per agreement'} prior).`
                      : prev.cancellation_instructions
                  }));
                  haptics.notificationSuccess();
                };
                reader.readAsText(file.slice(0, 120000));
              }}
            />
          </label>

          {/* Vendor Name */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Input
              label="Vendor or Provider Name"
              required
              placeholder="e.g. Snowflake Data Cloud"
              value={formData.vendor_name}
              onChange={(e) => handleChange('vendor_name', e.target.value)}
              error={formErrors.vendor_name}
            />

            {/* Non-blocking duplicate vendor warning */}
            <AnimatePresence>
              {duplicateVendor && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                    padding: '8px 12px',
                    borderRadius: 10,
                    backgroundColor: 'rgba(217, 119, 6, 0.1)',
                    border: '1px solid rgba(217, 119, 6, 0.25)',
                    color: '#B45309',
                    fontSize: 11,
                    lineHeight: 1.4
                  }}
                >
                  <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>
                    <strong>Notice:</strong> An active contract for <strong>{duplicateVendor.vendor_name}</strong> already exists (${Math.round(duplicateVendor.annualized_value || duplicateVendor.cost_amount).toLocaleString()}/yr). This will register an additional commitment.
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Contract Name */}
          <Input
            label="Contract / Plan Description"
            placeholder="e.g. Enterprise Capacity Reservation"
            value={formData.contract_name}
            onChange={(e) => handleChange('contract_name', e.target.value)}
          />

          {/* Category & Billing Cycle */}
          <div className="form-row-2col">
            <Select
              label="Category"
              value={formData.category}
              onChange={(e) => handleChange('category', e.target.value)}
              options={VALID_CATEGORIES}
            />

            <Select
              label="Billing Cycle"
              value={formData.billing_cycle}
              onChange={(e) => handleChange('billing_cycle', e.target.value)}
              options={VALID_BILLING_CYCLES}
            />
          </div>

          {/* Cost Amount */}
          <Input
            label="Cost Per Billing Cycle ($)"
            type="number"
            step="any"
            required
            placeholder="e.g. 54000"
            value={formData.cost_amount}
            onChange={(e) => handleChange('cost_amount', e.target.value)}
            error={formErrors.cost_amount}
          />

          {/* Dates: Start & End */}
          <div className="form-row-2col">
            <Input
              label="Start Date"
              type="date"
              value={formData.start_date}
              onChange={(e) => handleChange('start_date', e.target.value)}
            />

            <Input
              label="End Date"
              type="date"
              required
              value={formData.end_date}
              onChange={(e) => handleChange('end_date', e.target.value)}
              error={formErrors.end_date}
            />
          </div>

          {/* Notice Period */}
          <Input
            label="Notice Period (Calendar Days)"
            type="number"
            min="0"
            required
            value={formData.notice_period_days}
            onChange={(e) => handleChange('notice_period_days', e.target.value)}
            error={formErrors.notice_period_days}
            helperText="Days required prior to renewal to prevent automatic roll-forward"
          />

          {/* Owner Details */}
          <div className="form-row-2col">
            <Input
              label="Owner Name"
              required
              value={formData.owner_name}
              onChange={(e) => handleChange('owner_name', e.target.value)}
              error={formErrors.owner_name}
            />

            <Input
              label="Owner Email"
              type="email"
              value={formData.owner_email}
              onChange={(e) => handleChange('owner_email', e.target.value)}
            />
          </div>

          {/* Document Attachment Upload (Feature 1: Max 2MB, PDF/Image) */}
          <div className="form-field-group">
            <label className="field-label">
              Document Attachment (PDF or Image, max 2MB)
            </label>

            {formData.document_attachment ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderRadius: 10,
                  backgroundColor: 'var(--surface-2)',
                  border: '1px solid var(--card-border)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      backgroundColor: 'rgba(201, 243, 29, 0.15)',
                      color: 'var(--lime-text)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <FileText size={16} />
                  </div>
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {formData.document_attachment.name}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--ink-3)' }}>
                      {(formData.document_attachment.size / 1024).toFixed(0)} KB &middot; Attached
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRemoveAttachment}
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
                  <Trash2 size={16} />
                </button>
              </div>
            ) : (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,image/*"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                  id="add-contract-file-input"
                />
                <label
                  htmlFor="add-contract-file-input"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    height: 44,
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
                  <span>Choose file to attach (PDF, PNG, JPG)</span>
                </label>
                {fileError && (
                  <span style={{ fontSize: 11, color: 'var(--critical, #DC2626)', marginTop: 4, display: 'block', fontWeight: 600 }}>
                    {fileError}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Cancellation Instructions */}
          <div className="form-field-group">
            <label className="field-label">
              Cancellation Instructions on Record
            </label>
            <div
              className="input-well-container"
              style={{
                height: 'auto',
                minHeight: 74,
                padding: '10px 14px',
                borderRadius: 10,
                backgroundColor: 'var(--surface-1)',
                border: '1px solid var(--card-border)',
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)'
              }}
            >
              <textarea
                rows={2}
                value={formData.cancellation_instructions}
                onChange={(e) => handleChange('cancellation_instructions', e.target.value)}
                placeholder="e.g. Written notice to account-executive@vendor.com 60 days before anniversary."
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: 13,
                  fontWeight: 500,
                  color: 'var(--ink)',
                  resize: 'vertical',
                  fontFamily: 'inherit'
                }}
              />
            </div>
          </div>

          {/* Document Reference URL */}
          <Input
            label="Document Reference (URL / Vault ID)"
            placeholder="https://vault.internal/contracts/..."
            value={formData.document_reference}
            onChange={(e) => handleChange('document_reference', e.target.value)}
          />

          {/* Internal Notes */}
          <div className="form-field-group">
            <label className="field-label">
              Internal Team Notes
            </label>
            <div
              className="input-well-container"
              style={{
                height: 'auto',
                minHeight: 74,
                padding: '10px 14px',
                borderRadius: 10,
                backgroundColor: 'var(--surface-1)',
                border: '1px solid var(--card-border)',
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)'
              }}
            >
              <textarea
                rows={2}
                value={formData.notes}
                onChange={(e) => handleChange('notes', e.target.value)}
                placeholder="e.g. Usage running below capacity; renegotiate seat minimum next cycle."
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: 13,
                  fontWeight: 500,
                  color: 'var(--ink)',
                  resize: 'vertical',
                  fontFamily: 'inherit'
                }}
              />
            </div>
          </div>

          {/* Sticky Drawer Footer */}
          <div
            className="drawer-footer-bar"
            style={{
              paddingTop: 16,
              marginTop: 'auto',
              borderTop: '1px solid var(--card-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 12,
              position: 'sticky',
              bottom: 0,
              backgroundColor: 'var(--surface-1)',
              zIndex: 10
            }}
          >
            <button
              type="button"
              className="btn-secondary"
              onClick={attemptClose}
              style={{ height: 42, padding: '0 20px', borderRadius: 'var(--radius-pill)', fontWeight: 600, fontSize: 13 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary-lime"
              style={{ height: 42, padding: '0 24px', borderRadius: 'var(--radius-pill)', fontWeight: 700, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={16} strokeWidth={2.5} />
              <span>Save contract</span>
            </button>
          </div>
        </form>
      </motion.aside>

      <ConfirmExitModal
        isOpen={showConfirmExit}
        title="Discard contract draft?"
        message="You have unsaved details in this contract commitment. Are you sure you want to exit without saving?"
        confirmLabel="Yes, discard draft"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setShowConfirmExit(false);
          onClose();
        }}
        onCancel={() => setShowConfirmExit(false)}
      />
    </div>
  );
}
