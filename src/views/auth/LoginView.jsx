import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Radar,
  ArrowRight,
  Sparkles,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../../store/authContext.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { spring, prefersReducedMotion } from '../../lib/motion/tokens.js';
import { haptics } from '../../utils/haptics.js';

export function LoginView() {
  const { login, signup, isLoading, ROLES } = useAuth();
  const isReduced = prefersReducedMotion();

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('elena.rostova@meridian.internal');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [resetSent, setResetSent] = useState(false);

  const isSignUp = mode === 'signup';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    haptics.notificationSuccess();
    if (isSignUp) {
      signup({ email: email.trim(), name: fullName.trim() || undefined });
    } else {
      login({ email: email.trim(), password });
    }
  };

  const handleQuickLogin = (demoEmail, demoRole) => {
    haptics.impactMedium();
    setEmail(demoEmail);
    login({ email: demoEmail, role: demoRole });
  };

  const handleSSOLogin = (provider) => {
    haptics.impactMedium();
    login({
      email: email || 'elena.rostova@meridian.internal',
      role: ROLES.ADMIN,
      provider
    });
  };

  const demoAccounts = [
    { name: 'Elena R.', role: 'Admin', roleEnum: ROLES.ADMIN, title: 'Admin / Ops', email: 'elena.rostova@meridian.internal', dot: '#65A30D', bg: 'rgba(201, 243, 29, 0.22)', text: '#3F6212' },
    { name: 'Priya P.', role: 'Manager', roleEnum: ROLES.MANAGER, title: 'Procurement', email: 'priya.patel@meridian.internal', dot: '#4F46E5', bg: 'rgba(99, 102, 241, 0.12)', text: '#4338CA' },
    { name: 'Marcus V.', role: 'Finance', roleEnum: ROLES.FINANCE, title: 'Finance Lead', email: 'marcus.vance@meridian.internal', dot: '#059669', bg: 'rgba(16, 185, 129, 0.12)', text: '#047857' },
    { name: 'Sarah J.', role: 'HR', roleEnum: ROLES.HR, title: 'People Ops', email: 'sarah.jenkins@meridian.internal', dot: '#9333EA', bg: 'rgba(168, 85, 247, 0.12)', text: '#7E22CE' }
  ];

  return (
    <div
      style={{
        height: '100dvh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        backgroundColor: 'var(--canvas, #F8F9FA)',
        color: 'var(--ink, #0A0A0B)',
        padding: '24px 16px',
        position: 'relative',
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
        userSelect: 'none'
      }}
    >
      {/* Subtle Top Ambient Lime Glow */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          background: 'radial-gradient(ellipse 70% 45% at 50% -10%, rgba(201, 243, 29, 0.16), transparent 70%)'
        }}
      />

      <motion.div
        initial={isReduced ? false : { opacity: 0, y: 12, scale: 0.98, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
        transition={spring.smooth}
        style={{
          width: '100%',
          maxWidth: 410,
          margin: 'auto 0',
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: 16
        }}
      >
        {/* Brand Header */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 6 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 13,
              backgroundColor: '#0A0A0B',
              color: 'var(--lime, #C9F31D)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 18px rgba(10, 10, 11, 0.12)',
              marginBottom: 4
            }}
          >
            <Radar size={21} strokeWidth={2.3} />
          </div>
          <h1 style={{ fontSize: 21, fontWeight: 800, letterSpacing: '-0.025em', color: 'var(--ink)', margin: 0 }}>
            {isSignUp ? 'Create your Vesper account' : 'Welcome to Vesper'}
          </h1>
          <p style={{ fontSize: 12.5, color: 'var(--ink-3)', margin: 0 }}>
            {isSignUp
              ? 'Start tracking drop-dead dates & notice windows'
              : 'Contract deadline & procurement intelligence'}
          </p>
        </div>

        {/* Main Light Auth Card */}
        <div
          style={{
            backgroundColor: 'var(--surface-1, #FFFFFF)',
            border: '1px solid var(--card-border, #E5E7EB)',
            borderRadius: 22,
            padding: 22,
            boxShadow: '0 12px 34px -8px rgba(10, 10, 11, 0.08), 0 2px 6px rgba(10, 10, 11, 0.03)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16
          }}
        >
          {/* Segmented Sign In / Sign Up Switch */}
          <div
            role="tablist"
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              backgroundColor: 'var(--surface-2, #F3F4F6)',
              border: '1px solid var(--card-border, #E5E7EB)',
              borderRadius: 999,
              padding: 3,
              position: 'relative'
            }}
          >
            {[
              { id: 'signin', label: 'Sign in' },
              { id: 'signup', label: 'Create account' }
            ].map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setMode(tab.id);
                    setResetSent(false);
                    haptics.impactLight();
                  }}
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    height: 34,
                    border: 'none',
                    background: 'transparent',
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: active ? 700 : 500,
                    color: active ? 'var(--ink)' : 'var(--ink-3)',
                    cursor: 'pointer',
                    transition: 'color 140ms ease'
                  }}
                >
                  {active && (
                    <motion.div
                      layoutId="auth-mode-pill"
                      transition={spring.snappy}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: 999,
                        backgroundColor: 'var(--surface-1, #FFFFFF)',
                        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.07)',
                        border: '1px solid var(--card-border)',
                        zIndex: -1
                      }}
                    />
                  )}
                  <span style={{ position: 'relative', zIndex: 2 }}>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Auth Form */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <AnimatePresence initial={false}>
              {isSignUp && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  style={{ overflow: 'hidden' }}
                >
                  <Input
                    label="Full name"
                    icon={User}
                    required={isSignUp}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Elena Rostova"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <Input
              label="Work email"
              type="email"
              icon={Mail}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
            />

            <div style={{ position: 'relative' }}>
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                icon={Lock}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(prev => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: 12,
                  top: 32,
                  background: 'none',
                  border: 'none',
                  color: 'var(--ink-3)',
                  cursor: 'pointer',
                  padding: 4,
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>

            {!isSignUp && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--ink-2)', cursor: 'pointer', fontWeight: 500 }}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={{ accentColor: '#0A0A0B', width: 14, height: 14, cursor: 'pointer' }}
                  />
                  <span>Keep me signed in</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    haptics.impactLight();
                    setResetSent(true);
                    setTimeout(() => setResetSent(false), 3000);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--ink-2)',
                    fontWeight: 600,
                    fontSize: 12,
                    cursor: 'pointer'
                  }}
                >
                  Forgot password?
                </button>
              </div>
            )}

            {resetSent && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 10px',
                  borderRadius: 10,
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  color: '#065F46',
                  fontSize: 11.5,
                  fontWeight: 600
                }}
              >
                <CheckCircle2 size={14} />
                <span>Password reset link sent to {email}</span>
              </div>
            )}

            {/* Primary Lime CTA Button */}
            <motion.button
              type="submit"
              disabled={isLoading}
              whileHover={isReduced ? {} : { scale: 1.01 }}
              whileTap={isReduced ? {} : { scale: 0.98 }}
              transition={spring.snappy}
              className="btn-primary-lime"
              style={{
                width: '100%',
                height: 42,
                marginTop: 2,
                borderRadius: 999,
                backgroundColor: 'var(--lime, #C9F31D)',
                color: '#0A0A0B',
                fontSize: 13.5,
                fontWeight: 800,
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(201, 243, 29, 0.35)'
              }}
            >
              <span>{isLoading ? 'Please wait...' : isSignUp ? 'Create account & continue' : 'Sign in to workspace'}</span>
              <ArrowRight size={15} strokeWidth={2.4} />
            </motion.button>
          </form>

          {/* Divider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ flex: 1, height: 1, backgroundColor: 'var(--card-border)' }} />
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-3)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              or continue with
            </span>
            <div style={{ flex: 1, height: 1, backgroundColor: 'var(--card-border)' }} />
          </div>

          {/* SSO Quick Buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <button
              type="button"
              onClick={() => handleSSOLogin('Google')}
              style={{
                height: 38,
                borderRadius: 10,
                backgroundColor: 'var(--surface-1)',
                border: '1px solid var(--card-border)',
                color: 'var(--ink)',
                fontSize: 12.5,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                cursor: 'pointer',
                transition: 'background-color 140ms ease'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--surface-2)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--surface-1)'; }}
            >
              <span style={{ fontWeight: 800, color: '#EA4335' }}>G</span>
              <span>Google SSO</span>
            </button>

            <button
              type="button"
              onClick={() => handleSSOLogin('Microsoft')}
              style={{
                height: 38,
                borderRadius: 10,
                backgroundColor: 'var(--surface-1)',
                border: '1px solid var(--card-border)',
                color: 'var(--ink)',
                fontSize: 12.5,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                cursor: 'pointer',
                transition: 'background-color 140ms ease'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--surface-2)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--surface-1)'; }}
            >
              <span style={{ fontWeight: 800, color: '#0078D4' }}>M</span>
              <span>Microsoft</span>
            </button>
          </div>
        </div>

        {/* Quick Demo Logins Card */}
        <div
          style={{
            backgroundColor: 'var(--surface-1, #FFFFFF)',
            border: '1px solid var(--card-border, #E5E7EB)',
            borderRadius: 18,
            padding: 14,
            boxShadow: 'var(--shadow-card)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ink-3)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={12} style={{ color: '#65A30D' }} />
              Quick Demo Logins
            </span>
            <span style={{ fontSize: 10.5, color: 'var(--ink-3)' }}>1-click preview</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {demoAccounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => handleQuickLogin(acc.email, acc.roleEnum)}
                style={{
                  padding: '9px 10px',
                  borderRadius: 12,
                  backgroundColor: 'var(--surface-2, #F3F4F6)',
                  border: '1px solid var(--card-border)',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                  transition: 'border-color 140ms ease, background-color 140ms ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--ink-3)';
                  e.currentTarget.style.backgroundColor = 'var(--surface-1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--card-border)';
                  e.currentTarget.style.backgroundColor = 'var(--surface-2)';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, width: '100%' }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink)', whiteSpace: 'nowrap' }}>
                    {acc.name}
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '2px 7px',
                      borderRadius: 999,
                      backgroundColor: acc.bg,
                      color: acc.text,
                      fontSize: 10,
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                      flexShrink: 0
                    }}
                  >
                    <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: acc.dot }} />
                    {acc.role}
                  </span>
                </div>
                <span style={{ fontSize: 10.5, color: 'var(--ink-3)' }}>{acc.title}</span>
              </button>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
