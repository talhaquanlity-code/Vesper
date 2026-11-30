import React from 'react';
import { Lock, AlertCircle, Clock, CheckCircle2 } from 'lucide-react';

const STATUS_CONFIG = {
  critical: {
    label: 'Critical',
    dotClass: 'dot-critical',
    Icon: AlertCircle
  },
  action: {
    label: 'Action window',
    dotClass: 'dot-action',
    Icon: Clock
  },
  'action window': {
    label: 'Action window',
    dotClass: 'dot-action',
    Icon: Clock
  },
  safe: {
    label: 'Safe',
    dotClass: 'dot-safe',
    Icon: CheckCircle2
  },
  missed: {
    label: 'Locked-In',
    dotClass: 'dot-missed',
    Icon: Lock
  },
  'locked-in': {
    label: 'Locked-In',
    dotClass: 'dot-missed',
    Icon: Lock
  }
};

export function StatusBadge({
  status = 'safe',
  className = '',
  customLabel,
  isDaysBadge = false,
  isNegative = false,
  showIcon = false
}) {
  const norm = (status || 'safe').toLowerCase();
  const config = STATUS_CONFIG[norm] || STATUS_CONFIG.safe;
  const label = customLabel || config.label;
  const Icon = config.Icon;

  return (
    <span
      role="status"
      aria-label={`Urgency status: ${label}`}
      className={`status-pill status-indicator ${norm} ${isDaysBadge ? 'days-indicator' : ''} ${className}`}
      style={{ fontStyle: isNegative ? 'italic' : 'normal' }}
    >
      {showIcon && norm === 'missed' ? (
        <Lock size={11} strokeWidth={2} style={{ marginRight: 2 }} />
      ) : (
        <span className={`status-dot ${config.dotClass}`} />
      )}
      <span className="status-text tabular-nums">{label}</span>
    </span>
  );
}
