import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  ShieldCheck,
  CreditCard,
  Save,
  Check,
  LogOut,
  Volume2,
  VolumeX,
  Gauge,
  Bell,
  Plug,
  Sun,
  Moon,
  Lock,
  Eye,
  Compass
} from 'lucide-react';
import { useAuth } from '../store/authContext.jsx';
import { useRadar } from '../store/radarContext.jsx';
import { useNotifications } from '../store/notificationContext.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { useTheme } from '../utils/theme.jsx';
import { prefersReducedMotion } from '../lib/motion/tokens.js';
import { getPerfMode, setPerfMode } from '../lib/perf.js';
import { haptics } from '../utils/haptics.js';
import { Tooltip } from '../components/ui/Tooltip.jsx';
import { startGuidedTour } from '../components/GuidedTour.jsx';
import { ToursHubContent } from '../components/ToursHubContent.jsx';
import { BillingPanel } from '../components/BillingPanel.jsx';
import { isSoundEnabled, setSoundEnabled } from '../utils/sounds.js';

function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      style={{
        width: 42,
        height: 24,
        borderRadius: 999,
        backgroundColor: checked ? 'var(--lime)' : 'var(--surface-3)',
        border: '1px solid var(--card-border)',
        padding: 2,
        display: 'flex',
        alignItems: 'center',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        cursor: 'pointer',
        flexShrink: 0,
        transition: 'background-color 150ms ease'
      }}
    >
      <span
        style={{
          width: 18,
          height: 18,
          borderRadius: '50%',
          backgroundColor: checked ? '#0A0A0B' : '#FFFFFF',
          boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
        }}
      />
    </button>
  );
}

function SettingRow({ title, description, children, isLast = false }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 20,
        flexWrap: 'wrap',
        padding: '16px 0',
        borderBottom: isLast ? 'none' : '1px solid var(--card-border)'
      }}
    >
      <div style={{ flex: '1 1 240px', minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)' }}>{title}</div>
        {description && (
          <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 2, lineHeight: 1.4 }}>
            {description}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>{children}</div>
    </div>
  );
}

function KeyCap({ children }) {
  return (
    <kbd
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 24,
        padding: '3px 8px',
        borderRadius: 6,
        backgroundColor: 'var(--surface-2)',
        border: '1px solid var(--card-border)',
        boxShadow: '0 1px 0 var(--card-border)',
        fontFamily: 'monospace',
        fontSize: 11.5,
        fontWeight: 600,
        color: 'var(--ink)'
      }}
    >
      {children}
    </kbd>
  );
}

const CARD_STYLE = {
  padding: '24px 28px',
  borderRadius: 18,
  backgroundColor: 'var(--surface-1)',
  border: '1px solid var(--card-border)',
  boxShadow: 'var(--shadow-card)',
  display: 'flex',
  flexDirection: 'column',
  gap: 16
};

const INPUT_WELL_STYLE = {
  height: 38,
  padding: '0 12px',
  borderRadius: 10,
  backgroundColor: 'var(--surface-2)',
  border: '1px solid var(--card-border)',
  display: 'flex',
  alignItems: 'center'
};

const INPUT_STYLE = {
  width: '100%',
  height: '100%',
  background: 'transparent',
  border: 'none',
  outline: 'none',
  fontSize: 13,
  fontWeight: 500,
  color: 'var(--ink)'
};

export function Settings({ onOpenDateModal }) {
  const {
    currentUser,
    currentOrg,
    orgMembers = [],
    updateOrg,
    updateCurrentUser,
    blurMemberNames,
    setBlurMemberNames,
    accessPolicy,
    setHideNumbersGlobal,
    getMemberPermissions,
    updateMemberPermissions,
    previewAsMember,
    ALL_PAGE_IDS,
    switchRole,
    ROLES,
    logout
  } = useAuth();
  const { today, seedDemoData, clearDemoData, hasDemoData, contracts = [], enrichedContracts = [], allDecisionLog = [], setView } = useRadar();
  const { pushNotification, simulateEvent } = useNotifications();

  const [activeTab, setActiveTab] = useState(() => {
    try {
      const target = sessionStorage.getItem('vesper_settings_tab');
      if (target) {
        sessionStorage.removeItem('vesper_settings_tab');
        return target;
      }
    } catch {
      // ignore
    }
    return 'org';
  });

  useEffect(() => {
    const onOpenTab = (e) => {
      if (e?.detail) setActiveTab(e.detail);
    };
    window.addEventListener('vesper:open-settings-tab', onOpenTab);
    return () => window.removeEventListener('vesper:open-settings-tab', onOpenTab);
  }, []);
  const [orgName, setOrgName] = useState(currentOrg?.name || 'Acme Technologies');
  const [industry, setIndustry] = useState(currentOrg?.industry || 'Software & Technology');
  const [domain, setDomain] = useState(currentOrg?.domain || 'acme.internal');
  const [orgDescription, setOrgDescription] = useState(currentOrg?.description || '');
  const [orgLogo, setOrgLogo] = useState(currentOrg?.logo || null);
  const [userName, setUserName] = useState(currentUser?.name || 'Elena Rostova');
  const [userTitle, setUserTitle] = useState(currentUser?.title || 'VP Operations & Finance');
  const [userDept, setUserDept] = useState(currentUser?.department || '');
  const [userLocation, setUserLocation] = useState(currentUser?.location || '');
  const [userBio, setUserBio] = useState(currentUser?.bio || '');
  const [userAvatar, setUserAvatar] = useState(currentUser?.avatar || null);
  const [savedMessage, setSavedMessage] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [perfMode, setPerfModeState] = useState(() => getPerfMode());
  const [showDevTools, setShowDevTools] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 860px)').matches : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 860px)');
    const onChange = (e) => setIsDesktop(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const [prefs, setPrefs] = useState(() => {
    const defaults = {
      fiscalYearStart: 'January',
      defaultNoticeDays: 30,
      milestones: [60, 30, 14, 7, 1],
      weeklyDigest: true,
      autoEscalate: true,
      slackWebhook: '',
      slackChannel: '#finance-renewals',
      apiKey: 'vsp_live_9f4a2c8e1b7d4032',
      approvalThreshold: 25000,
      auditRetention: '1yr',
      shortcutsEnabled: true
    };
    try {
      const saved = JSON.parse(localStorage.getItem('vesper_workspace_prefs') || '{}');
      return { ...defaults, ...saved };
    } catch {
      return defaults;
    }
  });

  const updatePref = (key, val) => {
    setPrefs(prev => {
      const next = { ...prev, [key]: val };
      try {
        localStorage.setItem('vesper_workspace_prefs', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    triggerSaved();
  };

  const { currency, setCurrency, availableCurrencies } = useCurrency();
  const { theme, setTheme } = useTheme();
  const isReduced = prefersReducedMotion();

  const triggerSaved = () => {
    setSavedMessage(true);
    haptics.notificationSuccess();
    setTimeout(() => setSavedMessage(false), 2500);
  };

  const handleSaveOrg = async (e) => {
    e.preventDefault();
    await updateOrg({ name: orgName, industry, domain, description: orgDescription, logo: orgLogo });
    triggerSaved();
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateCurrentUser({
      name: userName.trim() || currentUser?.name,
      title: userTitle.trim(),
      department: userDept.trim(),
      location: userLocation.trim(),
      bio: userBio.trim(),
      avatar: userAvatar
    });
    triggerSaved();
  };

  const handleImageUpload = (file, onDone) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onDone(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRoleSwitch = (newRole) => {
    switchRole(newRole);
    triggerSaved();
  };

  const navGroups = [
    {
      heading: 'WORKSPACE',
      items: [
        { id: 'org', label: 'Company Profile', Icon: Building2 },
        { id: 'appearance', label: 'Appearance', Icon: Sun },
        { id: 'notifications', label: 'Notifications', Icon: Bell },
        { id: 'integrations', label: 'Integrations', Icon: Plug },
        { id: 'access', label: 'Access & Privacy', Icon: Lock },
        { id: 'security', label: 'Data & Security', Icon: ShieldCheck },
        { id: 'billing', label: 'Plan & Billing', Icon: CreditCard },
        { id: 'tours', label: 'Tours & Guides', Icon: Compass }
      ]
    }
  ];

  if (currentUser?.role !== ROLES.ADMIN) {
    return (
      <div
        style={{
          maxWidth: 520,
          margin: '32px auto',
          padding: '28px 32px',
          borderRadius: 16,
          backgroundColor: 'var(--surface-1)',
          border: '1px solid var(--card-border)',
          boxShadow: 'var(--shadow-card)',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14
        }}
      >
        <ShieldCheck size={28} style={{ color: 'var(--ink-2)' }} />
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>
            Administrator Access Required
          </h2>
          <p style={{ fontSize: 13, color: 'var(--ink-3)', marginTop: 6, lineHeight: 1.5 }}>
            Workspace Settings are restricted to Admins. You can manage your personal profile, theme, audio, and shortcuts from your Profile page.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            onClick={() => setView('profile')}
            className="btn-primary-lime"
            style={{ height: 36, padding: '0 16px', borderRadius: 999, fontSize: 12.5, fontWeight: 700 }}
          >
            Open Personal Profile
          </button>
          <button
            type="button"
            onClick={() => setView('radar')}
            className="btn-secondary"
            style={{ height: 36, padding: '0 16px', borderRadius: 999, fontSize: 12.5, fontWeight: 600 }}
          >
            Back to Radar
          </button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={isReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 980, width: '100%' }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink-3)', margin: 0 }}>
          Configure company profile, alert cadence, integrations, security, and billing.
        </p>

        {savedMessage && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 12px',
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

      {/* Two-Column Linear/Stripe Settings Shell */}
      <div
        style={{
          display: 'flex',
          flexDirection: isDesktop ? 'row' : 'column',
          alignItems: 'flex-start',
          gap: isDesktop ? 28 : 16,
          width: '100%'
        }}
      >
        {/* Left Navigation Rail */}
        <nav
          data-tour="settings-nav"
          aria-label="Settings sections"
          style={{
            width: isDesktop ? 216 : '100%',
            flexShrink: 0,
            position: isDesktop ? 'sticky' : 'static',
            top: isDesktop ? 16 : undefined,
            alignSelf: 'flex-start',
            display: 'flex',
            flexDirection: isDesktop ? 'column' : 'row',
            flexWrap: isDesktop ? 'nowrap' : 'wrap',
            gap: isDesktop ? 18 : 6
          }}
        >
          {navGroups.map((group) => (
            <div
              key={group.heading}
              style={{
                display: 'flex',
                flexDirection: isDesktop ? 'column' : 'row',
                flexWrap: isDesktop ? 'nowrap' : 'wrap',
                gap: 4
              }}
            >
              {isDesktop && (
                <div
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    color: 'var(--ink-3)',
                    padding: '0 10px 4px 10px'
                  }}
                >
                  {group.heading}
                </div>
              )}
              {group.items.map(({ id, label, Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    data-tour={id === 'tours' ? 'settings-tours' : undefined}
                    onClick={() => {
                      setActiveTab(id);
                      haptics.impactLight();
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      padding: '8px 12px',
                      borderRadius: 10,
                      border: active ? '1px solid var(--card-border)' : '1px solid transparent',
                      backgroundColor: active ? 'var(--surface-1)' : 'transparent',
                      boxShadow: active ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                      color: active ? 'var(--ink)' : 'var(--ink-2)',
                      fontSize: 13,
                      fontWeight: active ? 700 : 500,
                      cursor: 'pointer',
                      textAlign: 'left',
                      whiteSpace: 'nowrap',
                      transition: 'background-color 120ms ease, color 120ms ease'
                    }}
                  >
                    <Icon size={15} strokeWidth={active ? 2.1 : 1.75} style={{ color: active ? 'var(--ink)' : 'var(--ink-3)', flexShrink: 0 }} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Right Content Column */}
        <div style={{ flex: 1, minWidth: 0, width: '100%', maxWidth: 720, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* 1. Organization */}
          {activeTab === 'org' && (
            <div style={CARD_STYLE}>
              <div>
                <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>WORKSPACE PROFILE</span>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Organization Details</h3>
                <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: '3px 0 0 0' }}>
                  Manage your workspace identity, domain, fiscal calendar, and display currency.
                </p>
              </div>

              <form onSubmit={handleSaveOrg} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--card-border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 12,
                        backgroundColor: '#0A0A0B',
                        color: 'var(--lime)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 18,
                        fontWeight: 900,
                        overflow: 'hidden',
                        border: '1px solid var(--card-border)'
                      }}
                    >
                      {orgLogo ? (
                        <img src={orgLogo} alt={orgName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        (orgName || 'A')[0]
                      )}
                    </div>
                    <div>
                      <h4 style={{ fontSize: 14.5, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>{orgName}</h4>
                      <p style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--ink-3)', margin: '2px 0 0 0' }}>
                        Workspace ID: {currentOrg?.id || 'org_acme_01'}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <label
                      className="btn-secondary"
                      style={{ height: 32, padding: '0 12px', fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', cursor: 'pointer' }}
                    >
                      <span>Upload logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => handleImageUpload(e.target.files?.[0], setOrgLogo)}
                      />
                    </label>
                    {orgLogo && (
                      <button
                        type="button"
                        onClick={() => setOrgLogo(null)}
                        className="btn-secondary"
                        style={{ height: 32, padding: '0 10px', fontSize: 11.5, color: 'var(--critical, #DC2626)' }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                  <div className="form-field-group">
                    <label className="field-label">Organization Name *</label>
                    <div style={INPUT_WELL_STYLE}>
                      <input type="text" required value={orgName} onChange={(e) => setOrgName(e.target.value)} style={INPUT_STYLE} />
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label className="field-label">Primary Industry</label>
                    <div style={INPUT_WELL_STYLE}>
                      <input type="text" value={industry} onChange={(e) => setIndustry(e.target.value)} style={INPUT_STYLE} />
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label className="field-label">Workspace Domain</label>
                    <div style={INPUT_WELL_STYLE}>
                      <input type="text" value={domain} onChange={(e) => setDomain(e.target.value)} style={INPUT_STYLE} />
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label className="field-label">Display Currency</label>
                    <div style={INPUT_WELL_STYLE}>
                      <select
                        value={currency}
                        onChange={(e) => {
                          setCurrency(e.target.value);
                          triggerSaved();
                        }}
                        style={{ ...INPUT_STYLE, cursor: 'pointer' }}
                      >
                        {availableCurrencies.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code} ({c.symbol}) — {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label className="field-label">Fiscal Year Start</label>
                    <div style={INPUT_WELL_STYLE}>
                      <select
                        value={prefs.fiscalYearStart}
                        onChange={(e) => updatePref('fiscalYearStart', e.target.value)}
                        style={{ ...INPUT_STYLE, cursor: 'pointer' }}
                      >
                        {['January', 'April', 'July', 'October'].map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label className="field-label">Default Notice Window</label>
                    <div style={INPUT_WELL_STYLE}>
                      <select
                        value={prefs.defaultNoticeDays}
                        onChange={(e) => updatePref('defaultNoticeDays', Number(e.target.value))}
                        style={{ ...INPUT_STYLE, cursor: 'pointer' }}
                      >
                        {[30, 45, 60, 90].map((d) => (
                          <option key={d} value={d}>{d} days prior</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="form-field-group">
                  <label className="field-label">Company Description</label>
                  <textarea
                    rows={3}
                    value={orgDescription}
                    onChange={(e) => setOrgDescription(e.target.value)}
                    placeholder="Describe your organization, procurement scope, or renewal policy..."
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: 10,
                      backgroundColor: 'var(--surface-2)',
                      border: '1px solid var(--card-border)',
                      color: 'var(--ink)',
                      fontSize: 13,
                      lineHeight: 1.45,
                      resize: 'vertical',
                      outline: 'none'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 14, borderTop: '1px solid var(--card-border)' }}>
                  <button
                    type="submit"
                    className="btn-primary-lime"
                    style={{
                      height: 38,
                      padding: '0 20px',
                      borderRadius: 'var(--radius-pill)',
                      fontSize: 13,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7
                    }}
                  >
                    <Save size={14} strokeWidth={2.2} />
                    <span>Save Organization</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Tab: Appearance (Admin-only) */}
          {activeTab === 'appearance' && (
            <div style={CARD_STYLE}>
              <div>
                <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>APP EXPERIENCE</span>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Appearance, Audio &amp; Performance</h3>
                <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: '3px 0 0 0' }}>
                  Configure workspace theme, tactile sound feedback, and rendering performance mode.
                </p>
              </div>

              <div>
                <SettingRow title="Theme" description="Switch between Light and Dark mode">
                  <div
                    role="radiogroup"
                    aria-label="Theme"
                    style={{
                      display: 'inline-flex',
                      padding: 3,
                      borderRadius: 10,
                      backgroundColor: 'var(--surface-2)',
                      border: '1px solid var(--card-border)',
                      gap: 2
                    }}
                  >
                    {[
                      { id: 'light', label: 'Light', Icon: Sun },
                      { id: 'dark', label: 'Dark', Icon: Moon }
                    ].map(({ id, label, Icon }) => {
                      const active = theme === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setTheme(id);
                            haptics.impactLight();
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '5px 12px',
                            borderRadius: 7,
                            border: 'none',
                            fontSize: 12,
                            fontWeight: active ? 700 : 500,
                            cursor: 'pointer',
                            backgroundColor: active ? 'var(--surface-1)' : 'transparent',
                            color: active ? 'var(--ink)' : 'var(--ink-3)',
                            boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none'
                          }}
                        >
                          <Icon size={13} />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </SettingRow>

                <SettingRow
                  title={
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                      {soundOn ? <Volume2 size={15} style={{ color: 'var(--lime-text)' }} /> : <VolumeX size={15} style={{ color: 'var(--ink-3)' }} />}
                      <span>Tactile UI Sounds</span>
                    </span>
                  }
                  description="Subtle Web Audio feedback on clicks, switches, and saved actions"
                >
                  <ToggleSwitch
                    checked={soundOn}
                    label="Tactile UI Sounds"
                    onChange={() => {
                      const next = !soundOn;
                      setSoundEnabled(next);
                      setSoundOn(next);
                      if (next) haptics.notificationSuccess();
                    }}
                  />
                </SettingRow>

                <SettingRow
                  title={
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                      <Gauge size={15} style={{ color: 'var(--ink-2)' }} />
                      <span>Performance Mode</span>
                    </span>
                  }
                  description="Lite disables heavy blur and motion on older PCs and slow networks"
                  isLast
                >
                  <div
                    role="radiogroup"
                    aria-label="Performance Mode"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 2,
                      padding: 3,
                      borderRadius: 10,
                      backgroundColor: 'var(--surface-2)',
                      border: '1px solid var(--card-border)'
                    }}
                  >
                    {[
                      { id: 'auto', label: 'Auto' },
                      { id: 'lite', label: 'Lite' },
                      { id: 'full', label: 'Full' }
                    ].map((opt) => {
                      const active = perfMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            if (opt.id === perfMode) return;
                            setPerfModeState(opt.id);
                            setPerfMode(opt.id);
                          }}
                          style={{
                            padding: '5px 12px',
                            borderRadius: 7,
                            border: 'none',
                            fontSize: 12,
                            fontWeight: active ? 700 : 500,
                            cursor: 'pointer',
                            backgroundColor: active ? 'var(--surface-1)' : 'transparent',
                            color: active ? 'var(--ink)' : 'var(--ink-3)',
                            boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none'
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </SettingRow>
              </div>
            </div>
          )}

          {/* 2. Notifications & Cadence */}
          {activeTab === 'notifications' && (
            <div style={CARD_STYLE}>
              <div>
                <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>ALERT CADENCE</span>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Notifications &amp; Escalation</h3>
                <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: '3px 0 0 0' }}>
                  Configure reminder lead-times, weekly executive digests, and overdue escalations.
                </p>
              </div>

              <div>
                <SettingRow
                  title="Reminder Milestones"
                  description="Days before notice deadline to trigger owner alerts"
                >
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {[90, 60, 30, 14, 7, 1].map((d) => {
                      const active = prefs.milestones.includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? prefs.milestones.filter(x => x !== d)
                              : [...prefs.milestones, d].sort((a, b) => b - a);
                            updatePref('milestones', next);
                          }}
                          style={{
                            padding: '5px 11px',
                            borderRadius: 999,
                            fontSize: 11.5,
                            fontWeight: 700,
                            border: active ? '1px solid var(--ink)' : '1px solid var(--card-border)',
                            backgroundColor: active ? 'var(--ink)' : 'var(--surface-2)',
                            color: active ? 'var(--surface-1)' : 'var(--ink-2)',
                            cursor: 'pointer'
                          }}
                        >
                          {d}d
                        </button>
                      );
                    })}
                  </div>
                </SettingRow>

                <SettingRow
                  title="Weekly Executive Digest"
                  description="Monday 08:00 summary of upcoming 30-day spend at risk"
                >
                  <ToggleSwitch
                    checked={prefs.weeklyDigest}
                    label="Weekly Executive Digest"
                    onChange={() => updatePref('weeklyDigest', !prefs.weeklyDigest)}
                  />
                </SettingRow>

                <SettingRow
                  title="Auto-Escalate Overdue Contracts"
                  description="Notify Finance Admin when a notice deadline passes unresolved"
                  isLast
                >
                  <ToggleSwitch
                    checked={prefs.autoEscalate}
                    label="Auto-Escalate Overdue Contracts"
                    onChange={() => updatePref('autoEscalate', !prefs.autoEscalate)}
                  />
                </SettingRow>
              </div>
            </div>
          )}

          {/* 3. Integrations */}
          {activeTab === 'integrations' && (
            <div style={CARD_STYLE}>
              <div>
                <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>CONNECTED WORKFLOWS</span>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Slack, Calendar &amp; Webhooks</h3>
                <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: '3px 0 0 0' }}>
                  Route renewal alerts to Slack channels and manage procurement API keys.
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
                <div style={{ padding: '18px 20px', borderRadius: 14, backgroundColor: 'var(--surface-2)', border: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)' }}>Slack Alerts</div>
                  <input
                    type="text"
                    value={prefs.slackChannel}
                    onChange={(e) => updatePref('slackChannel', e.target.value)}
                    placeholder="#finance-renewals"
                    style={{ padding: '8px 11px', borderRadius: 8, border: '1px solid var(--card-border)', backgroundColor: 'var(--surface-1)', color: 'var(--ink)', fontSize: 12.5 }}
                  />
                  <input
                    type="url"
                    value={prefs.slackWebhook}
                    onChange={(e) => updatePref('slackWebhook', e.target.value)}
                    placeholder="https://hooks.slack.com/services/..."
                    style={{ padding: '8px 11px', borderRadius: 8, border: '1px solid var(--card-border)', backgroundColor: 'var(--surface-1)', color: 'var(--ink)', fontSize: 12.5 }}
                  />
                </div>

                <div style={{ padding: '18px 20px', borderRadius: 14, backgroundColor: 'var(--surface-2)', border: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)', marginBottom: 8 }}>Procurement API Key</div>
                    <div style={{ padding: '8px 11px', borderRadius: 8, border: '1px solid var(--card-border)', backgroundColor: 'var(--surface-1)', color: 'var(--ink)', fontSize: 12, fontFamily: 'monospace' }}>
                      {prefs.apiKey}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(prefs.apiKey);
                        triggerSaved();
                      }}
                      className="btn-secondary"
                      style={{ height: 32, padding: '0 14px', fontSize: 12, fontWeight: 600 }}
                    >
                      Copy Key
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePref('apiKey', `vsp_live_${Math.random().toString(36).slice(2, 14)}`)}
                      className="btn-secondary"
                      style={{ height: 32, padding: '0 14px', fontSize: 12, fontWeight: 600 }}
                    >
                      Regenerate
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3b. Access & Privacy (Admin Permissions Matrix) */}
          {activeTab === 'access' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={CARD_STYLE}>
                <div>
                  <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>ADMIN PRIVACY CONTROLS</span>
                  <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Global Number &amp; Data Privacy</h3>
                  <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: '3px 0 0 0' }}>
                    Control whether non-admins can see financial figures or other members&apos; contracts.
                  </p>
                </div>

                <div>
                  <SettingRow
                    title={
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <Eye size={15} />
                        <span>Hide Financial Numbers from Non-Admins</span>
                      </span>
                    }
                    description="Masks all dollar amounts ($••••) across Savings, Radar, Contracts, and Drawers for everyone except Admins. Synced with the Eye toggle."
                  >
                    <ToggleSwitch
                      checked={Boolean(accessPolicy?.hideNumbersGlobal)}
                      label="Hide Financial Numbers from Non-Admins"
                      onChange={() => {
                        const nextVal = !accessPolicy?.hideNumbersGlobal;
                        setHideNumbersGlobal(nextVal);
                        pushNotification({
                          category: 'security',
                          title: nextVal ? 'Numbers hidden from team' : 'Numbers revealed to team',
                          body: nextVal ? 'Non-admin accounts now see masked ($••••) figures.' : 'Non-admin accounts can now view figures.',
                          adminOnly: true,
                          targetView: 'settings',
                          showToast: false
                        });
                        triggerSaved();
                      }}
                    />
                  </SettingRow>

                  <SettingRow
                    title="Blur Other Members' Names"
                    description="Visually blurs team member names in shared lists for non-admin accounts."
                    isLast
                  >
                    <ToggleSwitch
                      checked={Boolean(blurMemberNames)}
                      label="Blur Other Members' Names"
                      onChange={() => {
                        setBlurMemberNames(!blurMemberNames);
                        triggerSaved();
                      }}
                    />
                  </SettingRow>
                </div>
              </div>

              <div style={CARD_STYLE}>
                <div>
                  <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>PER-MEMBER PERMISSIONS</span>
                  <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Page Access &amp; Data Isolation</h3>
                  <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: '3px 0 0 0' }}>
                    Choose which pages each member can open, whether they can see other people&apos;s contracts, and whether they can view numbers.
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {orgMembers.filter(m => m.role !== ROLES.ADMIN).map(member => {
                    const perms = getMemberPermissions(member);
                    const manageablePages = (ALL_PAGE_IDS || []).filter(p => p !== 'settings');
                    return (
                      <div
                        key={member.id}
                        style={{
                          padding: 16,
                          borderRadius: 16,
                          backgroundColor: 'var(--surface-2)',
                          border: '1px solid var(--card-border)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 12
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: '50%',
                                backgroundColor: 'var(--surface-1)',
                                border: '1px solid var(--card-border)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 12,
                                fontWeight: 700
                              }}
                            >
                              {member.initials || member.name?.[0] || 'U'}
                            </div>
                            <div>
                              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)' }}>{member.name}</div>
                              <div style={{ fontSize: 11.5, color: 'var(--ink-3)' }}>{member.role} · {member.title || member.email}</div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              previewAsMember(member);
                              setView('radar');
                            }}
                            className="btn-secondary"
                            style={{ height: 30, padding: '0 12px', fontSize: 11.5, fontWeight: 600 }}
                          >
                            Preview as {member.name.split(' ')[0]}
                          </button>
                        </div>

                        {/* Allowed Pages Pills */}
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-3)', marginBottom: 6 }}>
                            Allowed pages
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {manageablePages.map(pageId => {
                              const enabled = perms.allowedPages.includes(pageId);
                              return (
                                <button
                                  key={pageId}
                                  type="button"
                                  onClick={() => {
                                    const nextPages = enabled
                                      ? perms.allowedPages.filter(p => p !== pageId)
                                      : [...perms.allowedPages, pageId];
                                    updateMemberPermissions(member.id, { allowedPages: nextPages });
                                    triggerSaved();
                                  }}
                                  style={{
                                    height: 28,
                                    padding: '0 11px',
                                    borderRadius: 999,
                                    fontSize: 11.5,
                                    fontWeight: 600,
                                    textTransform: 'capitalize',
                                    backgroundColor: enabled ? '#111111' : 'var(--surface-1)',
                                    color: enabled ? '#C8F031' : 'var(--ink-3)',
                                    border: enabled ? '1px solid #111111' : '1px solid var(--card-border)',
                                    cursor: 'pointer'
                                  }}
                                >
                                  {pageId}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Data Isolation & Number Toggles */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, paddingTop: 4 }}>
                          <Tooltip content="When off, this member only sees contracts they own">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <ToggleSwitch
                                checked={Boolean(perms.canViewOthersData)}
                                label={`Allow ${member.name} to see others' contracts`}
                                onChange={() => {
                                  updateMemberPermissions(member.id, { canViewOthersData: !perms.canViewOthersData });
                                  triggerSaved();
                                }}
                              />
                              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-2)' }}>
                                {perms.canViewOthersData ? 'Can see all team contracts' : 'Own contracts only (others hidden)'}
                              </span>
                            </div>
                          </Tooltip>

                          <Tooltip content="Masks all dollar amounts ($••••) for this member">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <ToggleSwitch
                                checked={Boolean(perms.canViewNumbers)}
                                label={`Allow ${member.name} to see numbers`}
                                onChange={() => {
                                  updateMemberPermissions(member.id, { canViewNumbers: !perms.canViewNumbers });
                                  triggerSaved();
                                }}
                              />
                              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-2)' }}>
                                {perms.canViewNumbers ? 'Numbers visible' : 'Numbers hidden ($••••)'}
                              </span>
                            </div>
                          </Tooltip>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 4. Data & Security */}
          {activeTab === 'security' && (
            <div style={CARD_STYLE}>
              <div>
                <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>GOVERNANCE &amp; BACKUPS</span>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Data Export &amp; Approval Controls</h3>
                <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: '3px 0 0 0' }}>
                  Control spending approval thresholds, audit retention, and full workspace exports.
                </p>
              </div>

              <div>
                <SettingRow
                  title={
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <span>Blur Member Names for Non-Admins</span>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: 999,
                          backgroundColor: 'var(--surface-2)',
                          border: '1px solid var(--card-border)',
                          color: 'var(--ink-2)'
                        }}
                      >
                        Admin only
                      </span>
                    </span>
                  }
                  description="Visually blurs other team members' names across Team, Contracts, Radar, and Sidebar for non-admin users."
                >
                  <div
                    title={currentUser?.role !== ROLES.ADMIN ? 'Only Admins can change member privacy settings' : undefined}
                    style={{ opacity: currentUser?.role !== ROLES.ADMIN ? 0.5 : 1, pointerEvents: currentUser?.role !== ROLES.ADMIN ? 'none' : 'auto' }}
                  >
                    <ToggleSwitch
                      checked={Boolean(blurMemberNames)}
                      label="Blur Member Names for Non-Admins"
                      onChange={() => {
                        setBlurMemberNames(!blurMemberNames);
                        triggerSaved();
                      }}
                    />
                  </div>
                </SettingRow>

                <SettingRow
                  title="Executive Approval Threshold"
                  description="Require VP/Finance sign-off on renewals above this annual amount"
                >
                  <input
                    type="number"
                    value={prefs.approvalThreshold}
                    onChange={(e) => updatePref('approvalThreshold', Number(e.target.value) || 0)}
                    style={{
                      width: 130,
                      padding: '7px 11px',
                      borderRadius: 9,
                      border: '1px solid var(--card-border)',
                      backgroundColor: 'var(--surface-2)',
                      color: 'var(--ink)',
                      fontSize: 13,
                      fontWeight: 600,
                      textAlign: 'right'
                    }}
                  />
                </SettingRow>

                <SettingRow
                  title="Audit Log Retention"
                  description="How long immutable decision history is retained"
                >
                  <select
                    value={prefs.auditRetention}
                    onChange={(e) => updatePref('auditRetention', e.target.value)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: 9,
                      border: '1px solid var(--card-border)',
                      backgroundColor: 'var(--surface-2)',
                      color: 'var(--ink)',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    <option value="90d">90 days</option>
                    <option value="1yr">1 year</option>
                    <option value="7yr">7 years</option>
                  </select>
                </SettingRow>

                <SettingRow
                  title="Full Workspace Backup"
                  description="Download all contracts, org metadata, and decision audit logs as JSON"
                  isLast
                >
                  <button
                    type="button"
                    onClick={() => {
                      const payload = JSON.stringify({ exportedAt: new Date().toISOString(), org: currentOrg, contracts, decisionLog: allDecisionLog }, null, 2);
                      const blob = new Blob([payload], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `vesper_backup_${today}.json`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                    }}
                    className="btn-secondary"
                    style={{ height: 34, padding: '0 14px', fontSize: 12, fontWeight: 600 }}
                  >
                    Export JSON
                  </button>
                </SettingRow>
              </div>
            </div>
          )}

          {/* 5. Plan & Billing */}
          {activeTab === 'billing' && <BillingPanel />}

          {/* 6. Personal Profile & Experience */}
          {activeTab === 'profile' && (
            <>
              <form onSubmit={handleSaveProfile} style={CARD_STYLE}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--card-border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: '50%',
                        backgroundColor: 'var(--lime)',
                        color: '#0A0A0B',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 17,
                        fontWeight: 900,
                        overflow: 'hidden',
                        border: '1px solid var(--card-border)'
                      }}
                    >
                      {userAvatar ? (
                        <img src={userAvatar} alt={userName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        currentUser?.initials || userName[0]
                      )}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <h4 style={{ fontSize: 15, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>{userName}</h4>
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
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
                      <p style={{ fontSize: 11.5, fontFamily: 'monospace', color: 'var(--ink-3)', margin: '2px 0 0 0' }}>{currentUser?.email}</p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <label
                      className="btn-secondary"
                      style={{ height: 32, padding: '0 12px', fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', cursor: 'pointer' }}
                    >
                      <span>Upload photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => handleImageUpload(e.target.files?.[0], setUserAvatar)}
                      />
                    </label>
                    {userAvatar && (
                      <button
                        type="button"
                        onClick={() => setUserAvatar(null)}
                        className="btn-secondary"
                        style={{ height: 32, padding: '0 10px', fontSize: 11.5, color: 'var(--critical, #DC2626)' }}
                      >
                        Remove
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={logout}
                      className="btn-secondary"
                      style={{
                        height: 32,
                        padding: '0 12px',
                        borderRadius: 'var(--radius-pill)',
                        fontSize: 12,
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
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                  <div className="form-field-group">
                    <label className="field-label">Full Name</label>
                    <div style={INPUT_WELL_STYLE}>
                      <input type="text" value={userName} onChange={(e) => setUserName(e.target.value)} style={INPUT_STYLE} />
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label className="field-label">Job Title</label>
                    <div style={INPUT_WELL_STYLE}>
                      <input type="text" value={userTitle} onChange={(e) => setUserTitle(e.target.value)} style={INPUT_STYLE} />
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label className="field-label">Department</label>
                    <div style={INPUT_WELL_STYLE}>
                      <input type="text" value={userDept} onChange={(e) => setUserDept(e.target.value)} placeholder="e.g. Finance & Operations" style={INPUT_STYLE} />
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label className="field-label">Location</label>
                    <div style={INPUT_WELL_STYLE}>
                      <input type="text" value={userLocation} onChange={(e) => setUserLocation(e.target.value)} placeholder="e.g. San Francisco, CA" style={INPUT_STYLE} />
                    </div>
                  </div>
                </div>

                <div className="form-field-group">
                  <label className="field-label">Personal Bio / Notes</label>
                  <textarea
                    rows={3}
                    value={userBio}
                    onChange={(e) => setUserBio(e.target.value)}
                    placeholder="Add a short bio, responsibilities, or anything you'd like your team/admin to see..."
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: 10,
                      backgroundColor: 'var(--surface-2)',
                      border: '1px solid var(--card-border)',
                      color: 'var(--ink)',
                      fontSize: 13,
                      lineHeight: 1.45,
                      resize: 'vertical',
                      outline: 'none'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 12, borderTop: '1px solid var(--card-border)' }}>
                  <button
                    type="submit"
                    className="btn-primary-lime"
                    style={{
                      height: 38,
                      padding: '0 20px',
                      borderRadius: 'var(--radius-pill)',
                      fontSize: 13,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7
                    }}
                  >
                    <Save size={14} strokeWidth={2.2} />
                    <span>Save Personal Profile</span>
                  </button>
                </div>
              </form>

              <div style={CARD_STYLE}>
                <div>
                  <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>APP EXPERIENCE</span>
                  <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Audio &amp; Performance</h3>
                  <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: '3px 0 0 0' }}>
                    Tune tactile sound feedback and rendering smoothness for your device.
                  </p>
                </div>

                <div>
                  <SettingRow
                    title={
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                        {soundOn ? <Volume2 size={15} style={{ color: 'var(--lime-text)' }} /> : <VolumeX size={15} style={{ color: 'var(--ink-3)' }} />}
                        <span>Tactile UI Sounds</span>
                      </span>
                    }
                    description="Subtle Web Audio feedback on clicks, switches, and saved actions"
                  >
                    <ToggleSwitch
                      checked={soundOn}
                      label="Tactile UI Sounds"
                      onChange={() => {
                        const next = !soundOn;
                        setSoundEnabled(next);
                        setSoundOn(next);
                        if (next) haptics.notificationSuccess();
                      }}
                    />
                  </SettingRow>

                  <SettingRow
                    title={
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                        <Gauge size={15} style={{ color: 'var(--ink-2)' }} />
                        <span>Performance Mode</span>
                      </span>
                    }
                    description="Lite disables heavy blur and motion on older PCs and slow networks"
                    isLast
                  >
                    <div
                      role="radiogroup"
                      aria-label="Performance Mode"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 2,
                        padding: 3,
                        borderRadius: 10,
                        backgroundColor: 'var(--surface-2)',
                        border: '1px solid var(--card-border)'
                      }}
                    >
                      {[
                        { id: 'auto', label: 'Auto' },
                        { id: 'lite', label: 'Lite' },
                        { id: 'full', label: 'Full' }
                      ].map((opt) => {
                        const active = perfMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => {
                              if (opt.id === perfMode) return;
                              setPerfModeState(opt.id);
                              setPerfMode(opt.id);
                            }}
                            style={{
                              padding: '5px 12px',
                              borderRadius: 7,
                              border: 'none',
                              fontSize: 12,
                              fontWeight: active ? 700 : 500,
                              cursor: 'pointer',
                              backgroundColor: active ? 'var(--surface-1)' : 'transparent',
                              color: active ? 'var(--ink)' : 'var(--ink-3)',
                              boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none'
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </SettingRow>
                </div>
              </div>
            </>
          )}

          {/* 7. Keyboard Shortcuts */}
          {activeTab === 'shortcuts' && (
            <div style={CARD_STYLE}>
              <div>
                <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>KEYBOARD-FIRST</span>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Keyboard Shortcuts</h3>
                <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: '3px 0 0 0' }}>
                  Navigate Vesper without leaving the keyboard.
                </p>
              </div>

              <SettingRow
                title="Enable G-Chord Navigation"
                description="Press G followed by a letter key to jump between views"
              >
                <ToggleSwitch
                  checked={prefs.shortcutsEnabled !== false}
                  label="Enable G-Chord Navigation"
                  onChange={() => updatePref('shortcutsEnabled', prefs.shortcutsEnabled === false)}
                />
              </SettingRow>

              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {[
                  { label: 'Open Command Palette & Search', keys: ['⌘', 'K'] },
                  { label: 'Go to Radar Overview', keys: ['G', 'R'] },
                  { label: 'Go to Contracts Ledger', keys: ['G', 'C'] },
                  { label: 'Go to Reminders Cadence', keys: ['G', 'M'] },
                  { label: 'Go to Savings & Audit Trail', keys: ['G', 'S'] },
                  { label: 'Go to Team Members', keys: ['G', 'T'] },
                  { label: 'Go to Settings', keys: ['G', ','] },
                  { label: 'Close Open Drawer or Modal', keys: ['Esc'] }
                ].map((item, idx, arr) => (
                  <div
                    key={item.label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '11px 0',
                      borderBottom: idx === arr.length - 1 ? 'none' : '1px solid var(--card-border)'
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink-2)' }}>{item.label}</span>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      {item.keys.map((k, kIdx) => (
                        <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <KeyCap>{k}</KeyCap>
                          {item.keys.length === 2 && kIdx === 0 && item.keys[0] === 'G' && (
                            <span style={{ fontSize: 11, color: 'var(--ink-3)' }}>then</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tours & Guides Tab */}
          {activeTab === 'tours' && <ToursHubContent isEmbedded />}

          {/* Collapsible Developer & Demo Tools Footer */}
          <div style={{ marginTop: 4, borderTop: '1px solid var(--card-border)', paddingTop: 12 }}>
            <button
              type="button"
              onClick={() => setShowDevTools(prev => !prev)}
              style={{
                background: 'none',
                border: 'none',
                fontSize: 11.5,
                fontWeight: 600,
                color: 'var(--ink-3)',
                cursor: 'pointer',
                padding: '4px 0'
              }}
            >
              {showDevTools ? '▾ Hide Developer & Demo Tools' : '▸ Developer & Demo Tools (Role Preview, Date Simulator, Reset)'}
            </button>

            {showDevTools && (
              <div
                style={{
                  marginTop: 10,
                  padding: '14px 16px',
                  borderRadius: 14,
                  backgroundColor: 'var(--surface-2)',
                  border: '1px solid var(--card-border)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 10,
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {[ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE, ROLES.VIEWER].map(r => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleRoleSwitch(r)}
                      className="btn-secondary"
                      style={{
                        height: 30,
                        padding: '0 10px',
                        fontSize: 11.5,
                        fontWeight: currentUser?.role === r ? 700 : 500,
                        borderColor: currentUser?.role === r ? 'var(--ink)' : 'var(--card-border)'
                      }}
                    >
                      Role: {r}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" onClick={() => onOpenDateModal?.()} className="btn-secondary" style={{ height: 30, padding: '0 10px', fontSize: 11.5 }}>
                    Simulate Date ({today})
                  </button>
                  <button type="button" onClick={async () => { await seedDemoData(); triggerSaved(); }} className="btn-secondary" style={{ height: 30, padding: '0 10px', fontSize: 11.5 }}>
                    Seed Demo Data
                  </button>
                  {currentUser?.role === ROLES.ADMIN && hasDemoData && (
                    <button type="button" onClick={async () => { await clearDemoData(); triggerSaved(); }} className="btn-secondary" style={{ height: 30, padding: '0 10px', fontSize: 11.5, color: 'var(--critical, #DC2626)' }}>
                      Clear Demo Data
                    </button>
                  )}
                </div>

                <div style={{ width: '100%', paddingTop: 10, borderTop: '1px solid var(--card-border)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-3)', marginRight: 4 }}>
                    Simulate Notifications:
                  </span>
                  {[
                    { id: 'briefing', label: 'Startup Briefing' },
                    { id: 'deadline', label: 'Deadline Alert' },
                    { id: 'contract_activity', label: 'Contract Activity' },
                    { id: 'member_activity', label: 'Member Event' },
                    { id: 'security_change', label: 'Security Change' }
                  ].map(sim => (
                    <button
                      key={sim.id}
                      type="button"
                      onClick={() => simulateEvent(sim.id, enrichedContracts)}
                      className="btn-secondary"
                      style={{ height: 28, padding: '0 10px', fontSize: 11.5 }}
                    >
                      {sim.label}
                    </button>
                  ))}
                </div>

                <div style={{ width: '100%', paddingTop: 10, borderTop: '1px solid var(--card-border)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-3)', marginRight: 4 }}>
                    Guided Tour:
                  </span>
                  <button
                    type="button"
                    onClick={() => startGuidedTour('admin')}
                    className="btn-secondary"
                    style={{ height: 28, padding: '0 10px', fontSize: 11.5 }}
                  >
                    Start Admin Tour
                  </button>
                  <button
                    type="button"
                    onClick={() => startGuidedTour('member')}
                    className="btn-secondary"
                    style={{ height: 28, padding: '0 10px', fontSize: 11.5 }}
                  >
                    Start Member Tour
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
