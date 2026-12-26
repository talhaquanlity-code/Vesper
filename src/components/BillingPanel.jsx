import { useState, useEffect, useCallback } from 'react';
import { Check, ExternalLink, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { getBilling, startCheckout, openBillingPortal } from '../lib/billing.js';
import { useAuth } from '../store/authContext.jsx';

const ERROR_MESSAGES = {
  ALREADY_SOLO: 'You already have an active Solo plan. Upgrade to Team or manage your subscription in the billing portal.',
  ALREADY_TEAM: 'You already have an active Team plan.',
  NO_PADDLE_CUSTOMER: 'No Paddle billing profile is linked to this account yet.',
  PADDLE_NOT_LOADED: 'Paddle checkout could not load. Verify VITE_PADDLE_CLIENT_TOKEN and refresh.',
};

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function BillingPanel() {
  const { currentUser, activeWorkspaceId } = useAuth();
  const [billing, setBilling] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [paddleCustomerId, setPaddleCustomerId] = useState(null);
  const [workspaceBilling, setWorkspaceBilling] = useState(null);
  const [interval, setInterval] = useState('month');
  const [loading, setLoading] = useState(true);
  const [busyPlan, setBusyPlan] = useState(null);
  const [busyPortal, setBusyPortal] = useState(false);
  const [message, setMessage] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const loadBilling = useCallback(async () => {
    if (!currentUser?.id) return;
    setLoading(true);
    try {
      const [b, accRes, subRes, wsRes] = await Promise.all([
        getBilling(supabase),
        supabase
          .from('billing_accounts')
          .select('paddle_customer_id')
          .eq('user_id', currentUser.id)
          .maybeSingle(),
        supabase
          .from('subscriptions')
          .select('plan, billing_interval, status, cancel_at, current_period_end, paddle_subscription_id')
          .eq('user_id', currentUser.id)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        activeWorkspaceId
          ? supabase.rpc('workspace_billing', { p_workspace: activeWorkspaceId })
          : Promise.resolve({ data: null }),
      ]);
      setBilling(b);
      setPaddleCustomerId(accRes?.data?.paddle_customer_id || null);
      setSubscription(subRes?.data || null);
      setWorkspaceBilling(wsRes?.data || null);
    } catch (err) {
      setErrorMsg(ERROR_MESSAGES[err?.message] || 'Could not load billing status. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, [currentUser?.id, activeWorkspaceId]);

  useEffect(() => {
    loadBilling();
  }, [loadBilling]);

  const handleCheckout = async (plan) => {
    setErrorMsg(null);
    setMessage(null);
    setBusyPlan(plan);
    try {
      await startCheckout(supabase, {
        plan,
        interval,
        onActive: async (updated) => {
          if (!updated) {
            setMessage('Payment received. Your plan will update shortly.');
          } else {
            setMessage(`You are now on the ${updated.plan === 'team' ? 'Team' : 'Solo'} plan.`);
            await loadBilling();
          }
        },
      });
    } catch (err) {
      setErrorMsg(ERROR_MESSAGES[err?.message] || 'Billing request failed. Please try again shortly.');
    } finally {
      setBusyPlan(null);
    }
  };

  const handlePortal = async () => {
    setErrorMsg(null);
    setBusyPortal(true);
    try {
      await openBillingPortal(supabase);
    } catch (err) {
      setErrorMsg(ERROR_MESSAGES[err?.message] || 'Could not open billing portal. Please try again.');
    } finally {
      setBusyPortal(false);
    }
  };

  const currentPlan = billing?.plan || 'trial';
  const isPaid = currentPlan === 'solo' || currentPlan === 'team';
  const showManagePortal = isPaid && Boolean(paddleCustomerId);
  const showTeamIntro = billing?.team_intro_available === true && interval === 'month';

  const planLabel =
    currentPlan === 'team'
      ? 'Team'
      : currentPlan === 'solo'
        ? 'Solo'
        : currentPlan === 'expired'
          ? 'Expired'
          : '40-Day Trial';

  const plans = [
    {
      id: 'solo',
      name: 'Solo',
      tagline: 'For founders & solo operators',
      price: interval === 'month' ? '$8' : '$80',
      period: interval === 'month' ? '/month' : '/year',
      features: [
        '1 workspace & 1 seat',
        'Up to 50 active contracts',
        'Automated renewal reminders (60/30/14/7/1d)',
        'Savings ledger & CSV import',
      ],
    },
    {
      id: 'team',
      name: 'Team',
      tagline: 'For growing finance & ops teams',
      price: interval === 'month' ? '$84' : '$840',
      period: interval === 'month' ? '/month' : '/year',
      highlight: true,
      introNote: showTeamIntro ? '$49 for your first 40 days, then $84/month' : null,
      features: [
        'Unlimited workspaces',
        'Up to 14 team seats',
        'Unlimited active contracts',
        'Team invites & admin controls',
      ],
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Current Plan Summary */}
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
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="field-label" style={{ fontSize: 10, margin: 0 }}>CURRENT PLAN</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h3 style={{ fontSize: 20, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>
              {loading ? 'Loading...' : planLabel}
            </h3>
            {subscription?.status && isPaid && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: 999,
                  backgroundColor: subscription.status === 'past_due' ? 'rgba(220,38,38,0.1)' : 'var(--lime)',
                  color: subscription.status === 'past_due' ? '#B91C1C' : '#111111',
                  textTransform: 'capitalize',
                }}
              >
                {subscription.status.replace('_', ' ')}
              </span>
            )}
          </div>

          {!loading && currentPlan === 'trial' && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--ink-2)', fontWeight: 600 }}>
              <Clock size={14} />
              <span>{billing?.trial_days_left ?? 0} days left in your free trial</span>
            </div>
          )}

          {!loading && currentPlan === 'expired' && (
            <div style={{ fontSize: 12.5, color: '#B91C1C', fontWeight: 600 }}>
              Your workspace is read-only and automated reminders are paused. Choose a plan below to restore full access.
            </div>
          )}

          {!loading && isPaid && subscription && (
            <div style={{ fontSize: 12.5, color: 'var(--ink-3)', display: 'flex', flexDirection: 'column', gap: 2 }}>
              {subscription.cancel_at ? (
                <span style={{ color: '#B45309', fontWeight: 600 }}>
                  Ends on {formatDate(subscription.cancel_at)} (cancellation scheduled)
                </span>
              ) : subscription.current_period_end ? (
                <span>Renews on {formatDate(subscription.current_period_end)}</span>
              ) : null}
            </div>
          )}

          {!loading && workspaceBilling && (
            <div style={{ fontSize: 12, color: 'var(--ink-3)' }}>
              Active contracts: {workspaceBilling.active_contracts ?? 0}
              {workspaceBilling.contract_limit ? ` / ${workspaceBilling.contract_limit}` : ' (Unlimited)'}
              {' · '}Seat limit: {workspaceBilling.seat_limit ?? 1}
            </div>
          )}
        </div>

        {showManagePortal && (
          <button
            type="button"
            onClick={handlePortal}
            disabled={busyPortal}
            className="btn-secondary"
            style={{
              height: 36,
              padding: '0 16px',
              borderRadius: 999,
              fontSize: 12.5,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span>{busyPortal ? 'Opening...' : 'Manage billing'}</span>
            <ExternalLink size={13} />
          </button>
        )}
      </div>

      {errorMsg && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 14px',
            borderRadius: 12,
            backgroundColor: 'rgba(220, 38, 38, 0.08)',
            border: '1px solid rgba(220, 38, 38, 0.2)',
            color: '#B91C1C',
            fontSize: 12.5,
            fontWeight: 600,
          }}
        >
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      {message && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 14px',
            borderRadius: 12,
            backgroundColor: 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            color: '#065F46',
            fontSize: 12.5,
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
          <span>{message}</span>
        </div>
      )}

      {/* Interval Toggle */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <h4 style={{ fontSize: 14, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Choose a plan</h4>
        <div
          role="tablist"
          style={{
            display: 'inline-flex',
            backgroundColor: 'var(--surface-2)',
            border: '1px solid var(--card-border)',
            borderRadius: 999,
            padding: 3,
            gap: 2,
          }}
        >
          {[
            { id: 'month', label: 'Monthly' },
            { id: 'year', label: 'Yearly (Save 2 months)' },
          ].map((opt) => {
            const active = interval === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setInterval(opt.id)}
                style={{
                  height: 30,
                  padding: '0 14px',
                  borderRadius: 999,
                  border: 'none',
                  backgroundColor: active ? '#111111' : 'transparent',
                  color: active ? '#FFFFFF' : 'var(--ink-2)',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Plan Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        {plans.map((p) => {
          const isCurrent = currentPlan === p.id;
          return (
            <div
              key={p.id}
              style={{
                padding: '24px',
                borderRadius: 20,
                backgroundColor: 'var(--surface-1)',
                border: p.highlight ? '1.5px solid #111111' : '1px solid var(--card-border)',
                boxShadow: 'var(--shadow-card)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 18,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 17, fontWeight: 800, color: 'var(--ink)' }}>{p.name}</span>
                  {p.highlight && (
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 800,
                        padding: '3px 9px',
                        borderRadius: 999,
                        backgroundColor: '#D4F83C',
                        color: '#111111',
                      }}
                    >
                      Most Popular
                    </span>
                  )}
                </div>
                <span style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>{p.tagline}</span>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 4 }}>
                  <span style={{ fontSize: 32, fontWeight: 800, color: 'var(--ink)', letterSpacing: '-0.02em' }} className="tabular">
                    {p.price}
                  </span>
                  <span style={{ fontSize: 13, color: 'var(--ink-3)', fontWeight: 600 }}>{p.period}</span>
                </div>

                {p.introNote && (
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      backgroundColor: 'rgba(212, 248, 60, 0.25)',
                      color: '#111111',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {p.introNote}
                  </div>
                )}

                <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 0 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {p.features.map((f) => (
                    <li key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--ink-2)' }}>
                      <Check size={14} strokeWidth={2.5} style={{ color: '#111111', flexShrink: 0 }} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || busyPlan === p.id || (p.id === 'solo' && currentPlan === 'team')}
                onClick={() => handleCheckout(p.id)}
                className={p.highlight ? 'btn-primary-lime' : 'btn-secondary'}
                style={{
                  width: '100%',
                  height: 40,
                  borderRadius: 999,
                  fontSize: 13,
                  fontWeight: 800,
                  opacity: isCurrent || (p.id === 'solo' && currentPlan === 'team') ? 0.55 : 1,
                }}
              >
                {isCurrent
                  ? 'Current plan'
                  : busyPlan === p.id
                    ? 'Opening checkout...'
                    : `Choose ${p.name}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
