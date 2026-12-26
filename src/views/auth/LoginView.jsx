import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Radar, ArrowRight, ArrowLeft, Mail, Lock, User, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../store/authContext.jsx';
import { useNotifications } from '../../store/notificationContext.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { spring, prefersReducedMotion } from '../../lib/motion/tokens.js';
import { haptics } from '../../utils/haptics.js';

export function LoginView({ isRecoveryMode = false }) {
  const {
    signInWithPassword,
    signUp,
    signInWithGoogle,
    sendPasswordReset,
    updatePassword,
    clearPasswordRecovery,
    isLoading
  } = useAuth();
  const { pushNotification } = useNotifications();
  const isReduced = prefersReducedMotion();

  const [mode, setMode] = useState(isRecoveryMode ? 'recovery' : 'signin'); // 'signin' | 'signup' | 'forgot' | 'recovery'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [infoMsg, setInfoMsg] = useState(null);

  const effectiveMode = isRecoveryMode ? 'recovery' : mode;
  const isSignUp = effectiveMode === 'signup';
  const isForgot = effectiveMode === 'forgot';
  const isRecovery = effectiveMode === 'recovery';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (isRecovery) {
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        await updatePassword(password);
        haptics.notificationSuccess();
        pushNotification({
          category: 'security',
          title: 'Password updated',
          body: 'Your new password is active.',
          showToast: true
        });
      } catch (err) {
        haptics.notificationWarning();
        setErrorMsg(err?.message || 'Could not update password. Your reset link may have expired.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (isForgot) {
      if (!email.trim()) return;
      setSubmitting(true);
      try {
        await sendPasswordReset(email.trim());
        haptics.notificationSuccess();
        setInfoMsg(`Password reset link sent to ${email.trim()}. Check your inbox.`);
      } catch (err) {
        haptics.notificationWarning();
        setErrorMsg(err?.message || 'Could not send reset link. Please verify your email.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!email.trim() || !password) return;
    setSubmitting(true);
    try {
      if (isSignUp) {
        const res = await signUp({
          email: email.trim(),
          password,
          fullName: fullName.trim() || undefined
        });
        haptics.notificationSuccess();
        if (!res?.session) {
          setInfoMsg('Account created! Check your email to confirm your address, then sign in.');
        }
      } else {
        await signInWithPassword({ email: email.trim(), password });
        haptics.notificationSuccess();
      }
    } catch (err) {
      haptics.notificationWarning();
      setErrorMsg(err?.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    haptics.impactMedium();
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err?.message || '';
      if (msg.toLowerCase().includes('provider') || msg.toLowerCase().includes('oauth')) {
        setErrorMsg('Google OAuth is not enabled yet in Supabase Dashboard -> Authentication -> Providers -> Google.');
      } else {
        setErrorMsg(msg || 'Could not start Google sign-in.');
      }
    }
  };

  const headerTitle = isRecovery
    ? 'Set New Password'
    : isForgot
      ? 'Reset your password'
      : isSignUp
        ? 'Create your Vesper account'
        : 'Welcome to Vesper';

  const headerSubtitle = isRecovery
    ? 'Choose a strong password for your Vesper account'
    : isForgot
      ? 'We will email you a secure password reset link'
      : isSignUp
        ? 'Track renewal dates and notice deadlines in one place.'
        : 'Never miss a contract cancellation deadline.';

  return (
    <div
      style={{
        height: '100dvh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        backgroundColor: '#EEF1F5',
        color: '#111111',
        padding: '24px 16px',
        position: 'relative',
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
        userSelect: 'none'
      }}
    >
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          background: 'radial-gradient(ellipse 70% 45% at 50% -10%, rgba(212, 248, 60, 0.22), transparent 70%)'
        }}
      />

      <motion.div
        initial={isReduced ? false : { opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={spring.smooth}
        style={{
          width: '100%',
          maxWidth: 420,
          margin: 'auto 0',
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: 18
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 6 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              backgroundColor: '#111111',
              color: '#D4F83C',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 18px rgba(17, 17, 17, 0.14)',
              marginBottom: 4
            }}
          >
            <Radar size={22} strokeWidth={2.3} />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.025em', color: '#111111', margin: 0 }}>
            {headerTitle}
          </h1>
          <p style={{ fontSize: 13, color: '#6B7280', margin: 0 }}>
            {headerSubtitle}
          </p>
        </div>

        <div
          className="rounded-[28px]"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: 28,
            padding: 26,
            boxShadow: '0 16px 40px -12px rgba(17, 17, 17, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 18
          }}
        >
          {!isForgot && !isRecovery && (
            <div
              role="tablist"
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                backgroundColor: '#F3F4F6',
                border: '1px solid #E5E7EB',
                borderRadius: 999,
                padding: 3
              }}
            >
              {[
                { id: 'signin', label: 'Sign In' },
                { id: 'signup', label: 'Sign Up' }
              ].map((tab) => {
                const active = effectiveMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setMode(tab.id);
                      setErrorMsg(null);
                      setInfoMsg(null);
                      haptics.impactLight();
                    }}
                    style={{
                      position: 'relative',
                      height: 36,
                      border: 'none',
                      backgroundColor: active ? '#FFFFFF' : 'transparent',
                      borderRadius: 999,
                      fontSize: 13,
                      fontWeight: active ? 700 : 500,
                      color: active ? '#111111' : '#6B7280',
                      boxShadow: active ? '0 2px 6px rgba(0, 0, 0, 0.06)' : 'none',
                      cursor: 'pointer'
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          {errorMsg && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                padding: '10px 12px',
                borderRadius: 12,
                backgroundColor: 'rgba(220, 38, 38, 0.08)',
                border: '1px solid rgba(220, 38, 38, 0.2)',
                color: '#B91C1C',
                fontSize: 12.5,
                fontWeight: 500,
                lineHeight: 1.4
              }}
            >
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                padding: '10px 12px',
                borderRadius: 12,
                backgroundColor: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                color: '#065F46',
                fontSize: 12.5,
                fontWeight: 500,
                lineHeight: 1.4
              }}
            >
              <CheckCircle2 size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{infoMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {!isRecovery && (
              <>
                <AnimatePresence initial={false}>
                  {isSignUp && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      style={{ overflow: 'hidden' }}
                    >
                      <Input
                        label="Full Name"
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
                  label="Work Email"
                  type="email"
                  icon={Mail}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                />
              </>
            )}

            {!isForgot && (
              <div style={{ position: 'relative' }}>
                {effectiveMode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setErrorMsg(null);
                      setInfoMsg(null);
                      haptics.impactLight();
                    }}
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 0,
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#6B7280',
                      cursor: 'pointer',
                      zIndex: 2
                    }}
                  >
                    Forgot password?
                  </button>
                )}
                <Input
                  label={isRecovery ? 'New Password' : 'Password'}
                  type={showPassword ? 'text' : 'password'}
                  icon={Lock}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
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
                    color: '#6B7280',
                    cursor: 'pointer',
                    padding: 4,
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            )}

            {isRecovery && (
              <Input
                label="Confirm Password"
                type={showPassword ? 'text' : 'password'}
                icon={Lock}
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
              />
            )}

            <motion.button
              type="submit"
              disabled={submitting || isLoading}
              whileHover={isReduced ? {} : { scale: 1.01 }}
              whileTap={isReduced ? {} : { scale: 0.98 }}
              transition={spring.snappy}
              style={{
                width: '100%',
                height: 44,
                marginTop: 4,
                borderRadius: 999,
                backgroundColor: '#D4F83C',
                color: '#111111',
                fontSize: 13.5,
                fontWeight: 800,
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: submitting ? 'wait' : 'pointer',
                boxShadow: '0 4px 14px rgba(212, 248, 60, 0.35)'
              }}
            >
              <span>
                {submitting
                  ? 'Please wait...'
                  : isRecovery
                    ? 'Update Password'
                    : isForgot
                      ? 'Send reset link'
                      : isSignUp
                        ? 'Create Account'
                        : 'Sign In'}
              </span>
              <ArrowRight size={15} strokeWidth={2.4} />
            </motion.button>
          </form>

          {(isForgot || isRecovery) ? (
            <button
              type="button"
              onClick={() => {
                if (isRecovery) clearPasswordRecovery();
                setMode('signin');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              style={{
                background: 'none',
                border: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                fontSize: 12.5,
                fontWeight: 600,
                color: '#4B5563',
                cursor: 'pointer'
              }}
            >
              <ArrowLeft size={14} />
              <span>Back to Sign In</span>
            </button>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ flex: 1, height: 1, backgroundColor: '#E5E7EB' }} />
                <span style={{ fontSize: 11, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  or
                </span>
                <div style={{ flex: 1, height: 1, backgroundColor: '#E5E7EB' }} />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                style={{
                  height: 42,
                  borderRadius: 999,
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  color: '#111111',
                  fontSize: 13,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  transition: 'background-color 140ms ease'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#F9FAFB'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FFFFFF'; }}
              >
                <span style={{ fontWeight: 800, color: '#EA4335', fontSize: 14 }}>G</span>
                <span>Continue with Google</span>
              </button>
            </>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, fontSize: 12, color: '#6B7280' }}>
          <a href="/terms" style={{ color: '#6B7280', textDecoration: 'none' }}>Terms of Service</a>
          <span>·</span>
          <a href="/privacy" style={{ color: '#6B7280', textDecoration: 'none' }}>Privacy Policy</a>
        </div>
      </motion.div>
    </div>
  );
}
