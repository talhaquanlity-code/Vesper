import React, { useState } from 'react';
import { formatEditorialDate } from '../engine/dateUtils.js';
import { annualizedValue, rollForward } from '../engine/calculations.js';

export function ResolutionModal({
  actionType, // 'renew' | 'renegotiate' | 'cancel' | 'in_review'
  contract,
  today,
  onConfirm,
  onClose
}) {
  const [renegotiatedCost, setRenegotiatedCost] = useState(contract.cost_amount);
  const [renegotiateReason, setRenegotiateReason] = useState('');
  const [cancelDate, setCancelDate] = useState(today);
  const [cancelNote, setCancelNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!contract) return null;

  const rolled = rollForward(contract.start_date, contract.end_date);
  const currentAnnual = annualizedValue(contract.cost_amount, contract.billing_cycle);
  const newAnnual = annualizedValue(renegotiatedCost, contract.billing_cycle);
  const calculatedSavings = Math.max(0, currentAnnual - newAnnual);

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (actionType === 'renegotiate') {
      const cost = Number(renegotiatedCost);
      if (isNaN(cost) || cost <= 0) {
        setErrorMsg('Please enter a valid positive cost amount.');
        return;
      }
      if (!renegotiateReason.trim()) {
        setErrorMsg('A reason note is required when recording renegotiation.');
        return;
      }
      onConfirm({
        newCostAmount: cost,
        reasonNote: renegotiateReason.trim()
      });
    } else if (actionType === 'cancel') {
      if (!cancelDate) {
        setErrorMsg('Please specify the date notice was served.');
        return;
      }
      onConfirm({
        noticeSentDate: cancelDate,
        note: cancelNote.trim()
      });
    } else {
      onConfirm({});
    }
  };

  return (
    <div className="palette-backdrop" style={{ zIndex: 1200, alignItems: 'center', justifyContent: 'center', paddingTop: 0 }}>
      <div
        style={{
          backgroundColor: 'var(--surface-1)',
          maxWidth: '480px',
          width: '92%',
          padding: '28px',
          borderRadius: '28px',
          boxShadow: 'var(--shadow-float)',
          color: 'var(--ink)'
        }}
      >
        <h3 style={{ fontSize: '18px', fontWeight: 800, margin: '0 0 12px 0', color: 'var(--ink)' }}>
          {actionType === 'renew' && 'Roll Forward & Renew'}
          {actionType === 'renegotiate' && 'Record Renegotiation'}
          {actionType === 'cancel' && 'Serve Cancellation Notice'}
          {actionType === 'in_review' && 'Mark In Review'}
        </h3>

        {/* Plain language consequence preview */}
        <div style={{ marginBottom: 20, color: 'var(--ink-2)', fontSize: 13, lineHeight: 1.5 }}>
          {actionType === 'renew' && (
            <p style={{ margin: 0 }}>
              This will roll forward the term by {rolled.termMonths} months. The new agreement will run from{' '}
              <strong>{formatEditorialDate(rolled.startDate)}</strong> to{' '}
              <strong>{formatEditorialDate(rolled.endDate)}</strong> at the current cost of $
              {Math.round(currentAnnual).toLocaleString()}/yr. Status will remain Active.
            </p>
          )}

          {actionType === 'renegotiate' && (
            <p style={{ margin: 0 }}>
              This rolls the term forward to <strong>{formatEditorialDate(rolled.endDate)}</strong> and updates the cost.
              Any reduction from the current ${Math.round(currentAnnual).toLocaleString()}/yr is credited to Total Saved.
            </p>
          )}

          {actionType === 'cancel' && (
            <p style={{ margin: 0 }}>
              This marks the contract as <strong>Cancelled</strong>. The full annual value of $
              {Math.round(currentAnnual).toLocaleString()} will be credited to Total Saved, and the contract will be removed
              from active alerts.
            </p>
          )}

          {actionType === 'in_review' && (
            <p style={{ margin: 0 }}>
              This marks <strong>{contract.vendor_name}</strong> as <strong>In Review</strong> to indicate that negotiations
              or internal evaluations are actively underway.
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {actionType === 'renegotiate' && (
            <>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-3)', display: 'block', marginBottom: 4 }}>
                  New Cost per {contract.billing_cycle} ($)
                </label>
                <div className="input-well">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={renegotiatedCost}
                    onChange={e => setRenegotiatedCost(e.target.value)}
                    required
                  />
                </div>
                <span style={{ fontSize: 11.5, color: 'var(--ink-3)', marginTop: 4, display: 'block' }}>
                  New Annualized: ${Math.round(newAnnual).toLocaleString()}/yr (Annual Savings: $
                  {Math.round(calculatedSavings).toLocaleString()}/yr)
                </span>
              </div>

              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-3)', display: 'block', marginBottom: 4 }}>
                  Reason / Negotiation Notes (Required)
                </label>
                <div className="input-well">
                  <textarea
                    rows={2}
                    placeholder="e.g. Downsized seat tier from 75 to 60 seats; secured 10% loyalty rebate."
                    value={renegotiateReason}
                    onChange={e => setRenegotiateReason(e.target.value)}
                    required
                  />
                </div>
              </div>
            </>
          )}

          {actionType === 'cancel' && (
            <>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-3)', display: 'block', marginBottom: 4 }}>
                  Date Notice Sent
                </label>
                <div className="input-well">
                  <input
                    type="date"
                    value={cancelDate}
                    onChange={e => setCancelDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-3)', display: 'block', marginBottom: 4 }}>
                  Cancellation Notes (Optional)
                </label>
                <div className="input-well">
                  <textarea
                    rows={2}
                    placeholder="e.g. Emailed termination notice to account manager per master agreement clause 8.2."
                    value={cancelNote}
                    onChange={e => setCancelNote(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          {errorMsg && (
            <p style={{ color: 'var(--critical)', fontSize: 12, margin: '4px 0 0 0' }}>
              {errorMsg}
            </p>
          )}

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 12 }}>
            <button type="submit" className="btn-primary" style={{ flex: 1 }}>
              Confirm & Save
            </button>
            <button type="button" className="btn-secondary" onClick={onClose} style={{ flex: 1 }}>
              Never mind
            </button>
          </div>
        </form>
      </div>
    </div>
  );
  );
}

