import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Building2, User, ShieldCheck, Sparkles, CreditCard, Save, Check, LogOut, Coins, Calendar, Volume2, VolumeX } from 'lucide-react';
import { useAuth } from '../store/authContext.jsx';
import { useRadar } from '../store/radarContext.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';
import { isSoundEnabled, setSoundEnabled } from '../utils/sounds.js';

export function Settings({ onOpenDateModal }) {
  const {
    currentUser,
    currentOrg,
    updateOrg,
    switchRole,
    ROLES,
    logout
  } = useAuth();
  const { today, loadSampleData } = useRadar();

  const [activeTab, setActiveTab] = useState('org');
  const [orgName, setOrgName] = useState(currentOrg?.name || 'Acme Technologies');
  const [industry, setIndustry] = useState(currentOrg?.industry || 'Software & Technology');
  const [domain, setDomain] = useState(currentOrg?.domain || 'acme.internal');
  const [userName, setUserName] = useState(currentUser?.name || 'Elena Rostova');
  const [userTitle, setUserTitle] = useState(currentUser?.title || 'VP Operations & Finance');
  const [savedMessage, setSavedMessage] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const { currency, setCurrency, currencyInfo, availableCurrencies, format } = useCurrency();

  const isReduced = prefersReducedMotion();

  const handleSaveOrg = async (e) => {
    e.preventDefault();
    await updateOrg({ name: orgName, industry, domain });
    triggerSaved();
  };

  const triggerSaved = () => {
    setSavedMessage(true);
    haptics.notificationSuccess();
    setTimeout(() => setSavedMessage(false), 2500);
  };

  const handleRoleSwitch = (newRole) => {
    switchRole(newRole);
    triggerSaved();
  };

  const tabs = [
    { id: 'org', label: 'Organization' },
    { id: 'profile', label: 'My Profile' },
    { id: 'role-preview', label: 'Sandbox & Demo' },
    { id: 'billing', label: 'Plan & Billing' }
  ];

  return (
    <motion.div
      initial={isReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 720, margin: '0 auto', width: '100%' }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--ink)', margin: 0 }}>
            Settings & Workspace
          </h2>
          <p style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--ink-3)', margin: '2px 0 0 0' }}>
            Configure organization, display currency, profile, and role access.
          </p>
        </div>

        {savedMessage && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 12px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'rgba(22, 163, 74, 0.12)',
              border: '1px solid rgba(22, 163, 74, 0.3)',
              color: 'var(--safe, #16A34A)',
              fontSize: 11.5,
              fontWeight: 700
            }}
          >
            <Check size={13} strokeWidth={2.5} />
            <span>Changes saved</span>
          </motion.div>
        )}
      </div>

      {/* Navigation Tabs Pill Control */}
      <div
        role="tablist"
        style={{
          display: 'inline-flex',
          alignSelf: 'flex-start',
          alignItems: 'center',
          backgroundColor: 'var(--surface-2)',
          border: '1px solid var(--card-border)',
          borderRadius: 'var(--radius-pill)',
          padding: 3,
          gap: 2,
          maxWidth: '100%',
          overflowX: 'auto'
        }}
      >
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveTab(tab.id);
                haptics.impactLight();
              }}
              style={{
                position: 'relative',
                border: 'none',
                background: 'transparent',
                padding: '5px 13px',
                fontSize: 12,
                fontWeight: isSelected ? 700 : 500,
                color: isSelected ? 'var(--ink)' : 'var(--ink-2)',
                borderRadius: 'var(--radius-pill)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'color 140ms ease'
              }}
            >
              {isSelected && (
                <motion.div
                  layoutId={isReduced ? undefined : 'settings-tab-pill'}
                  transition={spring.snappy}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: 'var(--surface-1)',
                    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.07)',
                    border: '1px solid var(--card-border)',
                    zIndex: -1
                  }}
                />
              )}
              <span style={{ position: 'relative', zIndex: 1 }}>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Organization Settings */}
      {activeTab === 'org' && (
        <div
          className="vesper-calendar-card"
          style={{
            padding: '18px 20px',
            borderRadius: 18,
            backgroundColor: 'var(--surface-1)',
            border: '1px solid var(--card-border)',
            boxShadow: 'var(--shadow-card)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14
          }}
        >
          <div>
            <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>WORKSPACE PROFILE</span>
            <h3 style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Organization Details</h3>
            <p style={{ fontSize: 11.5, color: 'var(--ink-3)', margin: '2px 0 0 0' }}>Manage your workspace identity, domain, and display currency.</p>
          </div>

          <form onSubmit={handleSaveOrg} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBottom: 12, borderBottom: '1px solid var(--card-border)' }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: '#0A0A0B',
                  color: 'var(--lime)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 17,
                  fontWeight: 900
                }}
              >
                {(orgName || 'A')[0]}
              </div>
              <div>
                <h4 style={{ fontSize: 14, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>{orgName}</h4>
                <p style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--ink-3)', margin: '2px 0 0 0' }}>
                  Workspace ID: {currentOrg?.id || 'org_acme_01'}
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <div className="form-field-group">
                <label className="field-label">Organization Name *</label>
                <div className="input-well-container" style={{ height: 38, padding: '0 12px', borderRadius: 10, backgroundColor: 'var(--surface-2)', border: '1px solid var(--card-border)', display: 'flex', alignItems: 'center' }}>
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    style={{ width: '100%', height: '100%', background: 'transparent', border: 'none', outline: 'none', fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}
                  />
                </div>
              </div>

              <div className="form-field-group">
                <label className="field-label">Primary Industry</label>
                <div className="input-well-container" style={{ height: 38, padding: '0 12px', borderRadius: 10, backgroundColor: 'var(--surface-2)', border: '1px solid var(--card-border)', display: 'flex', alignItems: 'center' }}>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    style={{ width: '100%', height: '100%', background: 'transparent', border: 'none', outline: 'none', fontSize: 13, fontWeight: 500, color: 'var(--ink)', cursor: 'pointer' }}
                  >
                    <option value="Software & Technology">Software & Technology</option>
                    <option value="Fintech & Financial Services">Fintech & Financial Services</option>
                    <option value="Healthcare & Biotech">Healthcare & Biotech</option>
                    <option value="E-commerce & Retail">E-commerce & Retail</option>
                    <option value="Professional Services">Professional Services</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="form-field-group">
                <label className="field-label">Internal Domain</label>
                <div className="input-well-container" style={{ height: 38, padding: '0 12px', borderRadius: 10, backgroundColor: 'var(--surface-2)', border: '1px solid var(--card-border)', display: 'flex', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="acme.internal"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    style={{ width: '100%', height: '100%', background: 'transparent', border: 'none', outline: 'none', fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}
                  />
                </div>
              </div>

              <div className="form-field-group">
                <label className="field-label">Display Currency</label>
                <div className="input-well-container" style={{ height: 38, padding: '0 12px', borderRadius: 10, backgroundColor: 'var(--surface-2)', border: '1px solid var(--card-border)', display: 'flex', alignItems: 'center' }}>
                  <select
                    aria-label="Display Currency"
                    value={currency}
                    onChange={(e) => {
                      setCurrency(e.target.value);
                      triggerSaved();
                    }}
                    style={{ width: '100%', height: '100%', background: 'transparent', border: 'none', outline: 'none', fontSize: 13, fontWeight: 600, color: 'var(--ink)', cursor: 'pointer' }}
                  >
                    {availableCurrencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.code} ({c.symbol.trim()}) — {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 12, borderTop: '1px solid var(--card-border)' }}>
              <button
                type="submit"
                className="btn-primary-lime"
                style={{
                  height: 36,
                  padding: '0 18px',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: 12.5,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <Save size={14} strokeWidth={2.2} />
                <span>Save changes</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 2: User Profile */}
      {activeTab === 'profile' && (
        <div
          className="vesper-calendar-card"
          style={{
            padding: '18px 20px',
            borderRadius: 18,
            backgroundColor: 'var(--surface-1)',
            border: '1px solid var(--card-border)',
            boxShadow: 'var(--shadow-card)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14
          }}
        >
          <div>
            <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>USER CREDENTIALS</span>
            <h3 style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>My Profile</h3>
            <p style={{ fontSize: 11.5, color: 'var(--ink-3)', margin: '2px 0 0 0' }}>Your credentials and notice notification identity.</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBottom: 12, borderBottom: '1px solid var(--card-border)' }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  backgroundColor: 'var(--lime)',
                  color: '#0A0A0B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 16,
                  fontWeight: 900
                }}
              >
                {currentUser?.initials || userName[0]}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <h4 style={{ fontSize: 14, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>{userName}</h4>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: 'var(--surface-2)',
                      border: '1px solid var(--card-border)',
                      color: 'var(--ink)'
                    }}
                  >
                    {currentUser?.role}
                  </span>
                </div>
                <p style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--ink-3)', margin: '2px 0 0 0' }}>{currentUser?.email}</p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <div className="form-field-group">
                <label className="field-label">Full Name</label>
                <div className="input-well-container" style={{ height: 38, padding: '0 12px', borderRadius: 10, backgroundColor: 'var(--surface-2)', border: '1px solid var(--card-border)', display: 'flex', alignItems: 'center' }}>
                  <input
                    type="text"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    style={{ width: '100%', height: '100%', background: 'transparent', border: 'none', outline: 'none', fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}
                  />
                </div>
              </div>

              <div className="form-field-group">
                <label className="field-label">Job Title</label>
                <div className="input-well-container" style={{ height: 38, padding: '0 12px', borderRadius: 10, backgroundColor: 'var(--surface-2)', border: '1px solid var(--card-border)', display: 'flex', alignItems: 'center' }}>
                  <input
                    type="text"
                    value={userTitle}
                    onChange={(e) => setUserTitle(e.target.value)}
                    style={{ width: '100%', height: '100%', background: 'transparent', border: 'none', outline: 'none', fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}
                  />
                </div>
              </div>

              <div className="form-field-group">
                <label className="field-label">Email Address</label>
                <div className="input-well-container" style={{ height: 38, padding: '0 12px', borderRadius: 10, backgroundColor: 'var(--surface-2)', border: '1px solid var(--card-border)', display: 'flex', alignItems: 'center', opacity: 0.7 }}>
                  <input
                    type="email"
                    disabled
                    value={currentUser?.email || ''}
                    style={{ width: '100%', height: '100%', background: 'transparent', border: 'none', outline: 'none', fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}
                  />
                </div>
              </div>

              <div className="form-field-group">
                <label className="field-label">Assigned Role</label>
                <div className="input-well-container" style={{ height: 38, padding: '0 12px', borderRadius: 10, backgroundColor: 'var(--surface-2)', border: '1px solid var(--card-border)', display: 'flex', alignItems: 'center', opacity: 0.7 }}>
                  <input
                    type="text"
                    disabled
                    value={currentUser?.role || 'Admin'}
                    style={{ width: '100%', height: '100%', background: 'transparent', border: 'none', outline: 'none', fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}
                  />
                </div>
              </div>
            </div>

            {/* Tactile Sound Effects Preference */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderRadius: 12,
                backgroundColor: 'var(--surface-2)',
                border: '1px solid var(--card-border)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {soundOn ? (
                  <Volume2 size={16} style={{ color: 'var(--lime-text)' }} />
                ) : (
                  <VolumeX size={16} style={{ color: 'var(--ink-3)' }} />
                )}
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>
                    Tactile UI Sounds
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ink-3)' }}>
                    Subtle audio feedback on clicks, switches, and saved actions
                  </div>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={soundOn}
                onClick={() => {
                  const next = !soundOn;
                  setSoundEnabled(next);
                  setSoundOn(next);
                  if (next) haptics.notificationSuccess();
                }}
                style={{
                  width: 42,
                  height: 24,
                  borderRadius: 999,
                  backgroundColor: soundOn ? 'var(--lime)' : 'var(--surface-3)',
                  border: '1px solid var(--card-border)',
                  padding: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: soundOn ? 'flex-end' : 'flex-start',
                  cursor: 'pointer',
                  transition: 'background-color 150ms ease'
                }}
              >
                <span
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    backgroundColor: soundOn ? '#0A0A0B' : '#FFFFFF',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                  }}
                />
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--card-border)' }}>
              <button
                type="button"
                onClick={logout}
                className="btn-secondary"
                style={{
                  height: 36,
                  padding: '0 14px',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: 'var(--critical, #DC2626)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <LogOut size={13} />
                <span>Sign out</span>
              </button>

              <button
                type="button"
                onClick={triggerSaved}
                className="btn-primary-lime"
                style={{
                  height: 36,
                  padding: '0 18px',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: 12.5,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <Save size={14} strokeWidth={2.2} />
                <span>Save profile</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Dev Role Switcher */}
      {activeTab === 'role-preview' && (
        <div
          className="vesper-calendar-card"
          style={{
            padding: '18px 20px',
            borderRadius: 18,
            backgroundColor: 'var(--surface-1)',
            border: '1px solid var(--card-border)',
            boxShadow: 'var(--shadow-card)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14
          }}
        >
          <div>
            <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>DEVELOPER SANDBOX</span>
            <h3 style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Role Switcher (Preview)</h3>
            <p style={{ fontSize: 11.5, color: 'var(--ink-3)', margin: '2px 0 0 0' }}>
              Test role-based visibility without signing in and out.
            </p>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              backgroundColor: 'var(--surface-2)',
              border: '1px solid var(--card-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10
            }}
          >
            <div>
              <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>CURRENT ACTIVE PREVIEW ROLE</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--ink)' }}>{currentUser?.role}</span>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: 'var(--surface-1)',
                    border: '1px solid var(--card-border)',
                    color: 'var(--ink)'
                  }}
                >
                  Active
                </span>
              </div>
            </div>
            <span style={{ fontSize: 11.5, color: 'var(--ink-3)', maxWidth: 360 }}>
              {currentUser?.role === ROLES.ADMIN
                ? 'Full administrative access: Team management, contract deletion, settings control.'
                : 'Restricted role: Team management and sensitive controls are locked.'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
            {[
              { role: ROLES.ADMIN, desc: 'Full access + Team page + Contract add/edit' },
              { role: ROLES.MANAGER, desc: 'Review notice dates, edit contracts' },
              { role: ROLES.FINANCE, desc: 'Budget tracking, savings review' },
              { role: ROLES.HR, desc: 'People vendor reviews' },
              { role: ROLES.VIEWER, desc: 'Read-only access across dashboard' }
            ].map((item) => {
              const isActive = currentUser?.role === item.role;
              return (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => handleRoleSwitch(item.role)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: isActive ? '1px solid #0A0A0B' : '1px solid var(--card-border)',
                    backgroundColor: isActive ? '#0A0A0B' : 'var(--surface-1)',
                    color: isActive ? '#FFFFFF' : 'var(--ink)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    transition: 'all 140ms ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <span style={{ fontWeight: 800, fontSize: 13 }}>{item.role}</span>
                    {isActive && <Check size={14} style={{ color: 'var(--lime)' }} />}
                  </div>
                  <span style={{ fontSize: 11.5, color: isActive ? 'rgba(255, 255, 255, 0.7)' : 'var(--ink-3)', lineHeight: 1.35 }}>
                    {item.desc}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Telemetry Date Simulator & Demo Data Controls */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: 10,
              paddingTop: 12,
              borderTop: '1px solid var(--card-border)'
            }}
          >
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                backgroundColor: 'var(--surface-2)',
                border: '1px solid var(--card-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={14} style={{ color: 'var(--ink-2)' }} />
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-3)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Telemetry Date
                  </span>
                </div>
                <div className="tabular" style={{ fontSize: 14, fontWeight: 800, color: 'var(--ink)', marginTop: 3 }}>
                  {today}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenDateModal?.()}
                className="btn-secondary"
                style={{
                  height: 32,
                  padding: '0 12px',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: 12,
                  fontWeight: 600
                }}
              >
                Simulate
              </button>
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                backgroundColor: 'var(--surface-2)',
                border: '1px solid var(--card-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Sparkles size={14} style={{ color: 'var(--lime-text)' }} />
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-3)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Sample Data
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-2)', marginTop: 3 }}>
                  Reset workspace contracts & logs
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Reset workspace and reload default sample data?')) {
                    loadSampleData();
                    triggerSaved();
                  }
                }}
                className="btn-secondary"
                style={{
                  height: 32,
                  padding: '0 12px',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: 12,
                  fontWeight: 600
                }}
              >
                Reload demo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Plan & Billing */}
      {activeTab === 'billing' && (
        <div
          className="vesper-calendar-card"
          style={{
            padding: '18px 20px',
            borderRadius: 18,
            backgroundColor: 'var(--surface-1)',
            border: '1px solid var(--card-border)',
            boxShadow: 'var(--shadow-card)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14
          }}
        >
          <div>
            <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>WORKSPACE LIMITS</span>
            <h3 style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Plan & Subscription</h3>
            <p style={{ fontSize: 11.5, color: 'var(--ink-3)', margin: '2px 0 0 0' }}>Overview of active capacity and renewal tier.</p>
          </div>

          <div
            style={{
              padding: '16px 18px',
              borderRadius: 14,
              backgroundColor: '#0A0A0B',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12
            }}
          >
            <div>
              <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--lime)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                ACTIVE PLAN
              </span>
              <h3 style={{ fontSize: 17, fontWeight: 800, color: '#FFFFFF', margin: '2px 0 0 0' }}>
                {currentOrg?.plan || 'Enterprise Radar'}
              </h3>
              <p style={{ fontSize: 11.5, color: 'rgba(255, 255, 255, 0.65)', margin: '4px 0 0 0' }}>
                15 seats included &middot; Unlimited notice pipelines &middot; Real-time calendar sync
              </p>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#FFFFFF' }} className="tabular">
                {format(450)}<span style={{ fontSize: 12, fontWeight: 400, color: 'rgba(255, 255, 255, 0.6)' }}>/mo</span>
              </div>
              <span style={{ fontSize: 10.5, color: 'rgba(255, 255, 255, 0.5)' }}>Renews 15 Jan 2027</span>
            </div>
          </div>

          {/* Currency Configuration Row */}
          <div
            style={{
              padding: '14px 16px',
              borderRadius: 14,
              backgroundColor: 'var(--surface-2)',
              border: '1px solid var(--card-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Coins size={15} style={{ color: 'var(--lime-text)' }} />
                <h4 style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>
                  Workspace Base Currency
                </h4>
              </div>
              <p style={{ fontSize: 11.5, color: 'var(--ink-3)', margin: '2px 0 0 0' }}>
                Converts contract valuations, burn rates, and savings across all views.
              </p>
            </div>

            <div
              className="input-well-container"
              style={{
                height: 38,
                minWidth: 230,
                padding: '0 12px',
                borderRadius: 10,
                backgroundColor: 'var(--surface-1)',
                border: '1px solid var(--card-border)',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <select
                aria-label="Workspace Base Currency"
                value={currency}
                onChange={(e) => {
                  setCurrency(e.target.value);
                  triggerSaved();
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

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
            <div
              style={{
                padding: 18,
                borderRadius: 16,
                backgroundColor: 'var(--surface-2)',
                border: '1px solid var(--card-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              <span className="field-label" style={{ fontSize: 10 }}>SEAT UTILIZATION</span>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--ink)' }} className="tabular">
                {currentOrg?.seats_used || 5} <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--ink-3)' }}>/ {currentOrg?.seats_total || 15} seats used</span>
              </div>
              <div style={{ width: '100%', height: 6, borderRadius: 3, backgroundColor: 'var(--surface-3)', overflow: 'hidden' }}>
                <div style={{ height: '100%', backgroundColor: 'var(--lime)', width: `${((currentOrg?.seats_used || 5) / (currentOrg?.seats_total || 15)) * 100}%` }} />
              </div>
            </div>

            <div
              style={{
                padding: 18,
                borderRadius: 16,
                backgroundColor: 'var(--surface-2)',
                border: '1px solid var(--card-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              <span className="field-label" style={{ fontSize: 10 }}>CONTRACTS TRACKED</span>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--ink)' }} className="tabular">
                Unlimited <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--ink-3)' }}>capacity tier</span>
              </div>
              <span style={{ fontSize: 12, color: 'var(--safe, #16A34A)', fontWeight: 600 }}>Active operational tier</span>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
