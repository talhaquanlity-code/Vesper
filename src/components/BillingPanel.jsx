import { Check, Mail, Sparkles } from 'lucide-react';
import { CONTACT_MAILTO } from '../lib/planErrors.js';

export function BillingPanel() {
  const soloFeatures = [
    '1 workspace & 1 seat',
    'Up to 50 active contracts',
    'Automated renewal reminders (60/30/14/7/1d)',
    'Savings ledger & CSV import',
  ];

  const teamFeatures = [
    'Unlimited workspaces',
    'Up to 14 team seats',
    'Unlimited active contracts',
    'Team invites & admin access controls',
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header Banner */}
      <div
        style={{
          padding: '22px 26px',
          borderRadius: 18,
          backgroundColor: 'var(--surface-1)',
          border: '1px solid var(--card-border)',
          boxShadow: 'var(--shadow-card)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span className="field-label" style={{ fontSize: 10, margin: 0 }}>
            PLAN &amp; ACCESS
          </span>
          <h3 style={{ fontSize: 20, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>
            Simple, transparent pricing
          </h3>
          <p style={{ fontSize: 12.5, color: 'var(--ink-3)', margin: 0 }}>
            Solo is free for a limited time. Reach out directly for Team onboarding.
          </p>
        </div>

        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 12px',
            borderRadius: 999,
            backgroundColor: '#D4F83C',
            color: '#111111',
            fontSize: 11.5,
            fontWeight: 800,
          }}
        >
          <Sparkles size={13} strokeWidth={2.4} />
          <span>Free for a limited time</span>
        </span>
      </div>

      {/* Two-Tier Plan Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 16,
        }}
      >
        {/* Plan 1: Solo / Starter */}
        <div
          style={{
            padding: 24,
            borderRadius: 20,
            backgroundColor: 'var(--surface-1)',
            border: '1px solid var(--card-border)',
            boxShadow: 'var(--shadow-card)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 18,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: 17, fontWeight: 800, color: 'var(--ink)' }}>
                Solo / Starter
              </span>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 800,
                  padding: '3px 9px',
                  borderRadius: 999,
                  backgroundColor: 'rgba(212, 248, 60, 0.35)',
                  color: '#111111',
                  whiteSpace: 'nowrap',
                }}
              >
                Free for a limited time
              </span>
            </div>

            <span style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>
              For founders &amp; solo operators
            </span>

            <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
              <span
                style={{
                  fontSize: 34,
                  fontWeight: 800,
                  color: 'var(--ink)',
                  letterSpacing: '-0.02em',
                }}
              >
                Free
              </span>
              <span
                aria-label="Planned future price"
                title="Planned price after the free launch period"
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--ink-3)',
                }}
              >
                Planned price: $8/month
              </span>
            </div>

            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '8px 0 0 0',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {soloFeatures.map((f) => (
                <li
                  key={f}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12.5,
                    color: 'var(--ink-2)',
                  }}
                >
                  <Check size={14} strokeWidth={2.5} style={{ color: '#111111', flexShrink: 0 }} />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            disabled
            className="btn-secondary"
            style={{
              width: '100%',
              height: 40,
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 800,
              opacity: 0.85,
              cursor: 'default',
            }}
          >
            Current Plan / Free Access
          </button>
        </div>

        {/* Plan 2: Team / Pro ($80 exact, Contact Us) */}
        <div
          style={{
            padding: 24,
            borderRadius: 20,
            backgroundColor: 'var(--surface-1)',
            border: '1.5px solid #111111',
            boxShadow: 'var(--shadow-card)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 18,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: 17, fontWeight: 800, color: 'var(--ink)' }}>
                Team / Pro
              </span>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 800,
                  padding: '3px 9px',
                  borderRadius: 999,
                  backgroundColor: '#111111',
                  color: '#D4F83C',
                  whiteSpace: 'nowrap',
                }}
              >
                Teams
              </span>
            </div>

            <span style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>
              For growing finance &amp; ops teams
            </span>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 4 }}>
              <span
                className="tabular"
                style={{
                  fontSize: 34,
                  fontWeight: 800,
                  color: 'var(--ink)',
                  letterSpacing: '-0.02em',
                }}
              >
                $80
              </span>
            </div>

            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '8px 0 0 0',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {teamFeatures.map((f) => (
                <li
                  key={f}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12.5,
                    color: 'var(--ink-2)',
                  }}
                >
                  <Check size={14} strokeWidth={2.5} style={{ color: '#111111', flexShrink: 0 }} />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          <a
            href={CONTACT_MAILTO}
            className="btn-primary-lime"
            style={{
              width: '100%',
              height: 40,
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              textDecoration: 'none',
            }}
          >
            <Mail size={14} strokeWidth={2.3} />
            <span>Contact Us</span>
          </a>
        </div>
      </div>
    </div>
  );
}
