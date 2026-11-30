import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CalendarDays,
  Mail,
  Copy,
  Check,
  ChevronRight,
  ExternalLink,
  Clock,
  Sparkles
} from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { parseUTCDate } from '../engine/dateUtils.js';
import { generateICS } from '../engine/calendar.js';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';
import { StatusBadge } from '../components/StatusBadge.jsx';

const THRESHOLDS = [60, 30, 14, 7, 1];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatShortDate(dateStr) {
  const d = parseUTCDate(dateStr);
  if (!d) return dateStr || '—';
  return `${d.getUTCDate()} ${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function Reminders() {
  const {
    enrichedContracts = [],
    selectedContractId,
    selectContract,
    today
  } = useRadar();

  const isReduced = prefersReducedMotion();
  const { format } = useCurrency();
  const [copied, setCopied] = useState(false);

  // Filter only active contracts
  const activeContracts = useMemo(() => {
    return enrichedContracts
      .filter(c => c.status === 'Active')
      .sort((a, b) => a.days_until_notice - b.days_until_notice);
  }, [enrichedContracts]);

  // Group by urgency segments
  const groupedContracts = useMemo(() => {
    const thisWeek = [];
    const next30 = [];
    const later = [];

    activeContracts.forEach(c => {
      const days = c.days_until_notice;
      if (days <= 7) {
        thisWeek.push(c);
      } else if (days <= 30) {
        next30.push(c);
      } else {
        later.push(c);
      }
    });

    return { thisWeek, next30, later };
  }, [activeContracts]);

  const activeContract = useMemo(() => {
    if (selectedContractId) {
      return activeContracts.find(c => c.id === selectedContractId) || activeContracts[0] || null;
    }
    return activeContracts[0] || null;
  }, [activeContracts, selectedContractId]);

  // Pre-filled email draft
  const emailDraft = useMemo(() => {
    if (!activeContract) return null;
    const annualVal = Math.round(activeContract.annualized_value || 0);
    const subject = `Action Required: Notice Deadline for ${activeContract.vendor_name} (${activeContract.days_until_notice}d left)`;
    const body = `Hi ${activeContract.owner_name},\n\n` +
      `This is an operational notice reminder regarding ${activeContract.vendor_name} (${activeContract.contract_name || activeContract.category}).\n\n` +
      `Annual Value: ${format(activeContract.annualized_value || 0)}/yr\n` +
      `Notice Deadline: ${formatShortDate(activeContract.drop_dead_date)} (${activeContract.days_until_notice} calendar days away)\n` +
      `Contract End Date: ${formatShortDate(activeContract.end_date)}\n\n` +
      `Cancellation Instructions on record:\n${activeContract.cancellation_instructions || 'Please consult the master agreement on record.'}\n\n` +
      `Please confirm whether you plan to renew, renegotiate, or cancel before the drop-dead date.\n\n` +
      `— Operations Finance Desk`;

    const mailto = `mailto:${activeContract.owner_email || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    return { subject, body, mailto };
  }, [activeContract]);

  const handleCopyDraft = () => {
    if (!emailDraft) return;
    navigator.clipboard.writeText(emailDraft.body);
    setCopied(true);
    haptics.notificationSuccess();
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportAllCalendar = () => {
    const icsContent = generateICS(enrichedContracts, { includeThresholds: true });
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vesper_cadence_${today}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    haptics.impactMedium();
  };

  // Clean Cadence Stepper (Single clean label under node, zero duplicated text)
  const renderStepper = (contract) => {
    const days = contract.days_until_notice;

    return (
      <div style={{ position: 'relative', width: '100%', marginTop: 18, paddingTop: 6, paddingBottom: 4 }}>
        {/* Continuous connector line spanning full width between first and last node */}
        <div
          style={{
            position: 'absolute',
            top: 19,
            left: 18,
            right: 18,
            height: 2,
            backgroundColor: 'var(--surface-3)',
            zIndex: 0
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', position: 'relative', zIndex: 1, padding: '0 4px' }}>
          {THRESHOLDS.map((t) => {
            const isPassed = days < t;
            const isCurrentMilestone = days >= t - 7 && days <= t + 7;

            return (
              <div key={t} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 140ms ease',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                    ...(isPassed
                      ? {
                          backgroundColor: '#0F1117',
                          color: 'var(--lime)',
                          border: 'none'
                        }
                      : isCurrentMilestone
                      ? t <= 14
                        ? {
                            backgroundColor: 'var(--critical, #DC2626)',
                            color: '#FFFFFF',
                            boxShadow: '0 0 0 4px rgba(220, 38, 38, 0.2)'
                          }
                        : {
                            backgroundColor: 'var(--lime)',
                            color: '#0A0A0B',
                            boxShadow: '0 0 0 4px rgba(201, 243, 29, 0.3)'
                          }
                      : {
                          backgroundColor: 'var(--surface-1)',
                          color: 'var(--ink-4)',
                          border: '1px solid var(--card-border)'
                        })
                  }}
                >
                  {isPassed ? (
                    <Check size={13} strokeWidth={2.8} />
                  ) : isCurrentMilestone ? (
                    <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: 'currentColor' }} />
                  ) : (
                    <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--ink-4)' }} />
                  )}
                </div>

                {/* Single clean label under node (never duplicated) */}
                <span
                  className="tabular"
                  style={{
                    fontSize: 11,
                    fontWeight: isPassed || isCurrentMilestone ? 700 : 500,
                    color: isPassed
                      ? 'var(--ink)'
                      : isCurrentMilestone
                      ? t <= 14 ? 'var(--critical, #DC2626)' : 'var(--ink)'
                      : 'var(--ink-3)'
                  }}
                >
                  {t}d
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderSection = (title, contracts, dotColor) => {
    if (!contracts.length) return null;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 4px' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: dotColor }} />
          <h3 style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ink-3)', margin: 0 }}>
            {title} ({contracts.length})
          </h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {contracts.map(contract => {
            const isSelected = activeContract?.id === contract.id;
            const annualVal = Math.round(contract.annualized_value || 0).toLocaleString();
            const isCritical = contract.days_until_notice <= 14;

            return (
              <motion.div
                key={contract.id}
                onClick={() => {
                  selectContract(contract.id);
                  haptics.impactLight();
                }}
                whileHover={{ y: -1 }}
                transition={spring.snappy}
                style={{
                  padding: 18,
                  borderRadius: 20,
                  backgroundColor: 'var(--surface-1)',
                  border: isSelected ? '1px solid var(--ink)' : '1px solid var(--card-border)',
                  boxShadow: isSelected ? '0 4px 16px rgba(0, 0, 0, 0.08)' : 'var(--shadow-card)',
                  cursor: 'pointer',
                  transition: 'border 140ms ease, box-shadow 140ms ease'
                }}
              >
                {/* Contract Meta Row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: '50%',
                        backgroundColor: 'var(--surface-2)',
                        border: '1px solid var(--card-border)',
                        color: 'var(--ink)',
                        fontWeight: 800,
                        fontSize: 14,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}
                    >
                      {(contract.vendor_name || 'V')[0].toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0, overflow: 'hidden' }}>
                      <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {contract.vendor_name}
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink-3)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {contract.owner_name} &middot; Drop-dead: {formatShortDate(contract.drop_dead_date)}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--ink)' }} className="tabular">
                      {format(contract.annualized_value || 0)}<span style={{ fontSize: 11, fontWeight: 400, color: 'var(--ink-3)' }}>/yr</span>
                    </div>
                    <div
                      className="tabular"
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        marginTop: 2,
                        color: contract.days_until_notice < 0
                          ? 'var(--ink-3)'
                          : isCritical
                          ? 'var(--critical, #DC2626)'
                          : 'var(--action, #D97706)'
                      }}
                    >
                      {contract.days_until_notice >= 0 ? `${contract.days_until_notice}d left` : 'Missed'}
                    </div>
                  </div>
                </div>

                {/* Horizontal Stepper */}
                {renderStepper(contract)}
              </motion.div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={isReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', flexDirection: 'column', gap: 24 }}
    >
      {/* Top Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--ink)', margin: 0 }}>
            Cadence Timeline
          </h2>
          <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink-3)', margin: '4px 0 0 0' }}>
            Automated milestone warning cadence (60 / 30 / 14 / 7 / 1 days before drop-dead date)
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportAllCalendar}
          className="btn-secondary"
          style={{ height: 36, padding: '0 16px', borderRadius: 'var(--radius-pill)', fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 8 }}
        >
          <CalendarDays size={14} style={{ color: 'var(--ink-2)' }} />
          <span>Export iCal (.ics)</span>
        </button>
      </div>

      {/* 2-Column Responsive Bento Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Grouped Stepper Timeline */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {renderSection('Sending this week (≤ 7 days)', groupedContracts.thisWeek, 'var(--critical, #DC2626)')}
          {renderSection('Next 30 days', groupedContracts.next30, 'var(--action, #D97706)')}
          {renderSection('Later (> 30 days)', groupedContracts.later, 'var(--safe, #16A34A)')}
        </div>

        {/* Right Column: Tactile Communication Draft Box */}
        <div className="lg:col-span-5 sticky top-4">
          {activeContract && emailDraft ? (
            <div
              className="vesper-upnext-card"
              style={{
                borderRadius: 24,
                backgroundColor: 'var(--surface-1)',
                border: '1px solid var(--card-border)',
                padding: 24,
                boxShadow: 'var(--shadow-card)',
                display: 'flex',
                flexDirection: 'column',
                gap: 18
              }}
            >
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--card-border)', paddingBottom: 16 }}>
                <div>
                  <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>
                    Milestone Action
                  </span>
                  <h4 style={{ fontSize: 17, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>
                    {activeContract.vendor_name}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => selectContract(activeContract.id)}
                  className="btn-secondary"
                  style={{
                    height: 32,
                    padding: '0 12px',
                    fontSize: 12,
                    fontWeight: 600,
                    borderRadius: 'var(--radius-pill)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4
                  }}
                >
                  <span>Open drawer</span>
                  <ChevronRight size={13} />
                </button>
              </div>

              {/* Subject */}
              <div className="form-field-group">
                <label className="field-label">Subject</label>
                <div
                  className="input-well"
                  style={{
                    height: 40,
                    padding: '0 14px',
                    borderRadius: 12,
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--ink)',
                    userSelect: 'all',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {emailDraft.subject}
                </div>
              </div>

              {/* Prepared Notification Body */}
              <div className="form-field-group">
                <label className="field-label">Prepared Notification Body</label>
                <div
                  style={{
                    padding: 16,
                    borderRadius: 14,
                    backgroundColor: 'var(--surface-2)',
                    border: '1px solid var(--card-border)',
                    fontSize: 12,
                    fontFamily: 'monospace',
                    color: 'var(--ink)',
                    lineHeight: 1.6,
                    maxHeight: 220,
                    overflowY: 'auto',
                    whiteSpace: 'pre-wrap',
                    userSelect: 'all'
                  }}
                >
                  {emailDraft.body}
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 4 }}>
                <a
                  href={emailDraft.mailto}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary-lime"
                  style={{
                    flex: 1,
                    height: 42,
                    borderRadius: 'var(--radius-pill)',
                    fontWeight: 700,
                    fontSize: 13,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    textDecoration: 'none'
                  }}
                >
                  <Mail size={15} strokeWidth={2.2} />
                  <span>Send via email app</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyDraft}
                  className="btn-secondary"
                  style={{
                    height: 42,
                    padding: '0 18px',
                    borderRadius: 'var(--radius-pill)',
                    fontWeight: 600,
                    fontSize: 13,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  {copied ? <Check size={14} style={{ color: 'var(--safe, #16A34A)' }} /> : <Copy size={14} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div
              style={{
                padding: 40,
                textAlign: 'center',
                fontSize: 13,
                fontWeight: 500,
                color: 'var(--ink-3)',
                borderRadius: 24,
                backgroundColor: 'var(--surface-1)',
                border: '1px solid var(--card-border)'
              }}
            >
              Select a contract to review communication template.
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
