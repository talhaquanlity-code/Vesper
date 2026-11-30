import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Upload,
  ArrowRight,
  ArrowLeft,
  Check,
  Sparkles,
  ShieldCheck,
  Bell,
  Users,
  X
} from 'lucide-react';
import { useAuth } from '../../store/authContext.jsx';
import { useCurrency } from '../../store/currencyContext.jsx';
import { useRadar } from '../../store/radarContext.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { ConfirmExitModal } from '../../components/ConfirmExitModal.jsx';
import { spring, prefersReducedMotion } from '../../lib/motion/tokens.js';
import { haptics } from '../../utils/haptics.js';

const COMPANY_SIZES = ['1–10', '11–50', '51–200', '201–1000', '1000+'];

const GOALS_LIST = [
  'Prevent surprise auto-renewals',
  'Track drop-dead notice dates',
  'Cut redundant vendor spend',
  'Centralize signed contracts',
  'Automate owner reminders'
];

const CONTRACT_VOLUMES = [
  { id: '1-15', label: '1–15 contracts', sub: 'Early-stage stack' },
  { id: '16-50', label: '16–50 contracts', sub: 'Growing team' },
  { id: '51-150', label: '51–150 contracts', sub: 'Mid-market ops' },
  { id: '150+', label: '150+ contracts', sub: 'Enterprise portfolio' }
];

const ALERT_WINDOWS = [
  { days: 90, label: '90 days', desc: 'Early strategic review' },
  { days: 60, label: '60 days', desc: 'Recommended standard' },
  { days: 30, label: '30 days', desc: 'Fast-moving teams' },
  { days: 14, label: '14 days', desc: 'Urgent notice only' }
];

const APPROVERS = [
  'Finance & CFO',
  'Department Leads',
  'Procurement / Ops',
  'Founder / CEO'
];

export function CreateOrgView() {
  const { createOrg, isLoading, currentUser, logout } = useAuth();
  const { currency, setCurrency, availableCurrencies } = useCurrency();
  const { setRiskWindow } = useRadar();
  const isReduced = prefersReducedMotion();

  const [step, setStep] = useState(1); // 1 | 2 | 3
  const [orgName, setOrgName] = useState('');
  const [description, setDescription] = useState('');
  const [industry, setIndustry] = useState('Software & Technology');
  const [companySize, setCompanySize] = useState('11–50');
  const [logoPreview, setLogoPreview] = useState(null);
  const [showConfirmExit, setShowConfirmExit] = useState(false);

  const [goals, setGoals] = useState(['Prevent surprise auto-renewals', 'Track drop-dead notice dates']);
  const [contractVolume, setContractVolume] = useState('16-50');
  const [alertWindow, setAlertWindow] = useState(60);
  const [approverModel, setApproverModel] = useState('Finance & CFO');

  const isDirty = Boolean(orgName.trim() || description.trim() || logoPreview || step > 1);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const attemptExit = () => {
    if (isDirty) {
      setShowConfirmExit(true);
    } else {
      logout();
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setLogoPreview(url);
      haptics.impactLight();
    }
  };

  const toggleGoal = (goal) => {
    haptics.selectionChanged();
    setGoals(prev =>
      prev.includes(goal) ? prev.filter(g => g !== goal) : [...prev, goal]
    );
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (step === 1 && !orgName.trim()) {
      haptics.notificationWarning();
      return;
    }
    haptics.impactLight();
    if (step < 3) {
      setStep(prev => prev + 1);
    } else {
      haptics.notificationSuccess();
      setRiskWindow(alertWindow === 90 || alertWindow === 60 || alertWindow === 30 ? alertWindow : 60);
      createOrg({
        name: orgName.trim() || 'My Company',
        description: description.trim(),
        industry,
        companySize,
        goals,
        contractVolume,
        alertWindow,
        approverModel,
        logo: logoPreview
      });
    }
  };

  const handleBack = () => {
    haptics.impactLight();
    setStep(prev => Math.max(1, prev - 1));
  };

  const stepLabels = ['Company profile', 'Renewal portfolio', 'Alert workflow'];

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
        initial={isReduced ? false : { opacity: 0, y: 12, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={spring.smooth}
        style={{
          width: '100%',
          maxWidth: 540,
          margin: 'auto 0',
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: 16
        }}
      >
        {/* Top Progress Stepper + Exit Setup */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {stepLabels.map((label, idx) => {
              const num = idx + 1;
              const isCurrent = step === num;
              const isDone = step > num;
              return (
                <React.Fragment key={label}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        backgroundColor: isCurrent ? '#0A0A0B' : isDone ? 'var(--lime, #C9F31D)' : 'var(--surface-3, #E5E7EB)',
                        color: isCurrent ? 'var(--lime, #C9F31D)' : isDone ? '#0A0A0B' : 'var(--ink-3)',
                        fontSize: 11,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {isDone ? <Check size={12} strokeWidth={3} /> : num}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: isCurrent ? 700 : 500, color: isCurrent ? 'var(--ink)' : 'var(--ink-3)' }}>
                      {label}
                    </span>
                  </div>
                  {idx < stepLabels.length - 1 && (
                    <div style={{ width: 14, height: 1, backgroundColor: 'var(--card-border)' }} />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          <button
            type="button"
            onClick={attemptExit}
            title="Exit company setup"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '5px 10px',
              borderRadius: 999,
              backgroundColor: 'var(--surface-1)',
              border: '1px solid var(--card-border)',
              color: 'var(--ink-2)',
              fontSize: 11.5,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <X size={12} />
            <span>Exit</span>
          </button>
        </div>

        {/* Main Onboarding Card */}
        <div
          style={{
            backgroundColor: 'var(--surface-1, #FFFFFF)',
            border: '1px solid var(--card-border, #E5E7EB)',
            borderRadius: 22,
            padding: 24,
            boxShadow: '0 12px 34px -8px rgba(10, 10, 11, 0.08), 0 2px 6px rgba(10, 10, 11, 0.03)',
            display: 'flex',
            flexDirection: 'column',
            gap: 18
          }}
        >
          <form onSubmit={handleNext} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <AnimatePresence mode="wait">
              {/* STEP 1: COMPANY IDENTITY */}
              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={isReduced ? false : { opacity: 0, x: 10, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, x: -10, filter: 'blur(4px)' }}
                  transition={{ duration: 0.18 }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 15 }}
                >
                  <div>
                    <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#65A30D' }}>
                      Welcome{currentUser?.name ? `, ${currentUser.name}` : ''}
                    </span>
                    <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--ink)', margin: '2px 0 0 0', letterSpacing: '-0.02em' }}>
                      Tell us about your company
                    </h1>
                    <p style={{ fontSize: 12.5, color: 'var(--ink-3)', margin: '4px 0 0 0' }}>
                      We'll tailor your renewal radar and default governance rules.
                    </p>
                  </div>

                  {/* Logo Upload */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 14,
                        backgroundColor: 'var(--surface-2)',
                        border: '1px dashed var(--card-border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        flexShrink: 0
                      }}
                    >
                      {logoPreview ? (
                        <img src={logoPreview} alt="Company Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <Building2 size={22} style={{ color: 'var(--ink-3)' }} />
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '6px 12px',
                          borderRadius: 999,
                          backgroundColor: 'var(--surface-2)',
                          border: '1px solid var(--card-border)',
                          fontSize: 12,
                          fontWeight: 600,
                          color: 'var(--ink)',
                          cursor: 'pointer',
                          width: 'fit-content'
                        }}
                      >
                        <Upload size={13} />
                        <span>{logoPreview ? 'Change logo' : 'Upload company logo'}</span>
                        <input type="file" accept="image/*" onChange={handleLogoUpload} style={{ display: 'none' }} />
                      </label>
                      <span style={{ fontSize: 11, color: 'var(--ink-3)' }}>Optional · PNG or SVG</span>
                    </div>
                  </div>

                  <Input
                    label="Company or Organization Name"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="e.g. Acme Technologies"
                  />

                  <div className="form-field-group">
                    <label className="field-label">Company Description</label>
                    <div
                      className="input-well-container"
                      style={{
                        padding: '10px 14px',
                        borderRadius: 10,
                        backgroundColor: 'var(--surface-1)',
                        border: '1px solid var(--card-border)',
                        minHeight: 68
                      }}
                    >
                      <textarea
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="e.g. B2B SaaS finance & procurement team tracking annual vendor commitments."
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

                  <Select
                    label="Industry / Sector"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    options={[
                      'Software & Technology',
                      'Fintech & Financial Services',
                      'Healthcare & Biotech',
                      'E-commerce & Retail',
                      'Media & Entertainment',
                      'Professional Services',
                      'Manufacturing & Logistics',
                      'Other'
                    ]}
                  />

                  {/* Company Size Chips */}
                  <div className="form-field-group">
                    <label className="field-label">Company Size (Employees)</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {COMPANY_SIZES.map((sz) => {
                        const active = companySize === sz;
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => {
                              setCompanySize(sz);
                              haptics.selectionChanged();
                            }}
                            style={{
                              padding: '7px 14px',
                              borderRadius: 999,
                              border: active ? '1.5px solid #0A0A0B' : '1px solid var(--card-border)',
                              backgroundColor: active ? '#0A0A0B' : 'var(--surface-2)',
                              color: active ? '#FFFFFF' : 'var(--ink-2)',
                              fontSize: 12.5,
                              fontWeight: active ? 700 : 500,
                              cursor: 'pointer',
                              transition: 'all 130ms ease'
                            }}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* STEP 2: APOLLO-STYLE PORTFOLIO & GOALS QUESTIONS */}
              {step === 2 && (
                <motion.div
                  key="step-2"
                  initial={isReduced ? false : { opacity: 0, x: 10, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, x: -10, filter: 'blur(4px)' }}
                  transition={{ duration: 0.18 }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
                >
                  <div>
                    <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#65A30D', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Sparkles size={12} /> Personalize your radar
                    </span>
                    <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--ink)', margin: '2px 0 0 0', letterSpacing: '-0.02em' }}>
                      What brings {orgName || 'your team'} here?
                    </h1>
                    <p style={{ fontSize: 12.5, color: 'var(--ink-3)', margin: '4px 0 0 0' }}>
                      Select all that apply so we can prioritize the right insights.
                    </p>
                  </div>

                  {/* Multi-select Goals */}
                  <div className="form-field-group">
                    <label className="field-label">Primary Goals</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {GOALS_LIST.map((goal) => {
                        const selected = goals.includes(goal);
                        return (
                          <button
                            key={goal}
                            type="button"
                            onClick={() => toggleGoal(goal)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '8px 12px',
                              borderRadius: 12,
                              border: selected ? '1.5px solid #0A0A0B' : '1px solid var(--card-border)',
                              backgroundColor: selected ? 'rgba(201, 243, 29, 0.22)' : 'var(--surface-2)',
                              color: 'var(--ink)',
                              fontSize: 12.5,
                              fontWeight: selected ? 700 : 500,
                              cursor: 'pointer',
                              transition: 'all 130ms ease'
                            }}
                          >
                            {selected && <Check size={13} strokeWidth={2.8} style={{ color: '#3F6212' }} />}
                            <span>{goal}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Contract Volume Question */}
                  <div className="form-field-group">
                    <label className="field-label">Active Vendor & SaaS Contracts</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {CONTRACT_VOLUMES.map((vol) => {
                        const selected = contractVolume === vol.id;
                        return (
                          <button
                            key={vol.id}
                            type="button"
                            onClick={() => {
                              setContractVolume(vol.id);
                              haptics.selectionChanged();
                            }}
                            style={{
                              padding: '10px 12px',
                              borderRadius: 12,
                              border: selected ? '1.5px solid #0A0A0B' : '1px solid var(--card-border)',
                              backgroundColor: selected ? 'var(--surface-1)' : 'var(--surface-2)',
                              boxShadow: selected ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
                              textAlign: 'left',
                              cursor: 'pointer'
                            }}
                          >
                            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>{vol.label}</div>
                            <div style={{ fontSize: 11, color: 'var(--ink-3)', marginTop: 2 }}>{vol.sub}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Default Workspace Currency */}
                  <div className="form-field-group">
                    <label className="field-label">Reporting Currency</label>
                    <div
                      className="input-well-container"
                      style={{
                        height: 40,
                        padding: '0 12px',
                        borderRadius: 10,
                        backgroundColor: 'var(--surface-1)',
                        border: '1px solid var(--card-border)',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      <select
                        value={currency}
                        onChange={(e) => {
                          setCurrency(e.target.value);
                          haptics.selectionChanged();
                        }}
                        style={{
                          width: '100%',
                          height: '100%',
                          background: 'transparent',
                          border: 'none',
                          outline: 'none',
                          fontSize: 13,
                          fontWeight: 600,
                          color: 'var(--ink)',
                          cursor: 'pointer'
                        }}
                      >
                        {availableCurrencies.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code} ({c.symbol.trim()}) — {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* STEP 3: ALERT CADENCE & APPROVAL MODEL */}
              {step === 3 && (
                <motion.div
                  key="step-3"
                  initial={isReduced ? false : { opacity: 0, x: 10, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, x: -10, filter: 'blur(4px)' }}
                  transition={{ duration: 0.18 }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
                >
                  <div>
                    <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#65A30D', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Bell size={12} /> Finalize workflow
                    </span>
                    <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--ink)', margin: '2px 0 0 0', letterSpacing: '-0.02em' }}>
                      Set your notice & approval cadence
                    </h1>
                    <p style={{ fontSize: 12.5, color: 'var(--ink-3)', margin: '4px 0 0 0' }}>
                      You can customize these anytime inside Settings.
                    </p>
                  </div>

                  {/* Alert Window */}
                  <div className="form-field-group">
                    <label className="field-label">Default Risk Window</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {ALERT_WINDOWS.map((win) => {
                        const selected = alertWindow === win.days;
                        return (
                          <button
                            key={win.days}
                            type="button"
                            onClick={() => {
                              setAlertWindow(win.days);
                              haptics.selectionChanged();
                            }}
                            style={{
                              padding: '10px 12px',
                              borderRadius: 12,
                              border: selected ? '1.5px solid #0A0A0B' : '1px solid var(--card-border)',
                              backgroundColor: selected ? '#0A0A0B' : 'var(--surface-2)',
                              color: selected ? '#FFFFFF' : 'var(--ink)',
                              textAlign: 'left',
                              cursor: 'pointer'
                            }}
                          >
                            <div style={{ fontSize: 13.5, fontWeight: 800, color: selected ? 'var(--lime)' : 'var(--ink)' }}>
                              {win.label}
                            </div>
                            <div style={{ fontSize: 11, color: selected ? 'rgba(255,255,255,0.7)' : 'var(--ink-3)', marginTop: 2 }}>
                              {win.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Approval Ownership */}
                  <div className="form-field-group">
                    <label className="field-label">Who Approves Renewals?</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {APPROVERS.map((app) => {
                        const selected = approverModel === app;
                        return (
                          <button
                            key={app}
                            type="button"
                            onClick={() => {
                              setApproverModel(app);
                              haptics.selectionChanged();
                            }}
                            style={{
                              padding: '8px 13px',
                              borderRadius: 999,
                              border: selected ? '1.5px solid #0A0A0B' : '1px solid var(--card-border)',
                              backgroundColor: selected ? 'rgba(201, 243, 29, 0.22)' : 'var(--surface-2)',
                              color: 'var(--ink)',
                              fontSize: 12.5,
                              fontWeight: selected ? 700 : 500,
                              cursor: 'pointer'
                            }}
                          >
                            {app}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Summary Pill */}
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      backgroundColor: 'var(--surface-2)',
                      border: '1px solid var(--card-border)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      fontSize: 12,
                      color: 'var(--ink-2)'
                    }}
                  >
                    <ShieldCheck size={16} style={{ color: '#65A30D', flexShrink: 0 }} />
                    <span>
                      Workspace <strong>{orgName || 'My Company'}</strong> ({industry}, {companySize} team) ready with {alertWindow}d notice radar.
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Footer Navigation */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingTop: 12, borderTop: '1px solid var(--card-border)' }}>
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handleBack}
                  className="btn-secondary"
                  style={{
                    height: 40,
                    padding: '0 16px',
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <ArrowLeft size={14} />
                  <span>Back</span>
                </button>
              ) : (
                <span style={{ fontSize: 11.5, color: 'var(--ink-3)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Users size={13} /> Step {step} of 3
                </span>
              )}

              <motion.button
                type="submit"
                disabled={isLoading}
                whileTap={isReduced ? {} : { scale: 0.97 }}
                className="btn-primary-lime"
                style={{
                  height: 40,
                  padding: '0 22px',
                  borderRadius: 999,
                  backgroundColor: 'var(--lime, #C9F31D)',
                  color: '#0A0A0B',
                  fontSize: 13.5,
                  fontWeight: 800,
                  border: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(201, 243, 29, 0.35)'
                }}
              >
                <span>{step < 3 ? 'Continue' : isLoading ? 'Creating workspace...' : 'Continue to invite team'}</span>
                <ArrowRight size={15} strokeWidth={2.4} />
              </motion.button>
            </div>
          </form>
        </div>
      </motion.div>

      <ConfirmExitModal
        isOpen={showConfirmExit}
        title="Exit company setup?"
        message="Are you sure you want to exit? Your company profile and preferences have not been saved yet."
        confirmLabel="Yes, exit setup"
        cancelLabel="Continue setup"
        onConfirm={() => {
          setShowConfirmExit(false);
          logout();
        }}
        onCancel={() => setShowConfirmExit(false)}
      />
    </div>
  );
}
