import { Lock } from 'lucide-react';

const STATUS_CONFIG = {
  critical: {
    label: 'Critical',
    dotColor: '#E11D48',
    textColor: '#BE123C'
  },
  action: {
    label: 'Action window',
    dotColor: '#D97706',
    textColor: '#B45309'
  },
  'action window': {
    label: 'Action window',
    dotColor: '#D97706',
    textColor: '#B45309'
  },
  safe: {
    label: 'Safe',
    dotColor: '#10B981',
    textColor: '#047857'
  },
  missed: {
    label: 'Locked-In',
    dotColor: '#64748B',
    textColor: '#475569'
  },
  'locked-in': {
    label: 'Locked-In',
    dotColor: '#64748B',
    textColor: '#475569'
  }
};

export function StatusBadge({
  status = 'safe',
  className = '',
  customLabel,
  isNegative = false,
  showIcon = false
}) {
  const norm = (status || 'safe').toLowerCase();
  const config = STATUS_CONFIG[norm] || STATUS_CONFIG.safe;
  const label = customLabel || config.label;

  return (
    <span
      role="status"
      aria-label={`Urgency status: ${label}`}
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        fontSize: 12.5,
        fontWeight: 600,
        lineHeight: 1,
        color: config.textColor,
        fontStyle: isNegative ? 'italic' : 'normal',
        whiteSpace: 'nowrap'
      }}
    >
      {showIcon && norm === 'missed' ? (
        <Lock size={11} strokeWidth={2.2} style={{ color: config.dotColor, flexShrink: 0 }} />
      ) : (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            backgroundColor: config.dotColor,
            flexShrink: 0
          }}
        />
      )}
      <span className="tabular-nums">{label}</span>
    </span>
  );
}
