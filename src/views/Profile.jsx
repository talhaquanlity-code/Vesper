import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  User,
  Save,
  Check,
  LogOut,
  Keyboard
} from 'lucide-react';
import { useAuth } from '../store/authContext.jsx';
import { prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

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
  borderRadius: 16,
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

export function Profile() {
  const { currentUser, updateCurrentUser, logout } = useAuth();
  const isReduced = prefersReducedMotion();

  const [userName, setUserName] = useState(currentUser?.name || 'Elena Rostova');
  const [userTitle, setUserTitle] = useState(currentUser?.title || 'VP Operations & Finance');
  const [userDept, setUserDept] = useState(currentUser?.department || '');
  const [userLocation, setUserLocation] = useState(currentUser?.location || '');
  const [userBio, setUserBio] = useState(currentUser?.bio || '');
  const [userAvatar, setUserAvatar] = useState(currentUser?.avatar || null);
  const [savedMessage, setSavedMessage] = useState(false);

  const [shortcutsEnabled, setShortcutsEnabled] = useState(() => {
    try {
      const prefs = JSON.parse(localStorage.getItem('vesper_workspace_prefs') || '{}');
      return prefs.shortcutsEnabled !== false;
    } catch {
      return true;
    }
  });

  const triggerSaved = () => {
    setSavedMessage(true);
    haptics.notificationSuccess();
    setTimeout(() => setSavedMessage(false), 2500);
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

  const handleImageUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUserAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleShortcuts = () => {
    const next = !shortcutsEnabled;
    setShortcutsEnabled(next);
    try {
      const prefs = JSON.parse(localStorage.getItem('vesper_workspace_prefs') || '{}');
      localStorage.setItem('vesper_workspace_prefs', JSON.stringify({ ...prefs, shortcutsEnabled: next }));
    } catch {
      // ignore storage errors
    }
    triggerSaved();
  };

  return (
    <motion.div
      data-tour="profile-main"
      initial={isReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 920, width: '100%' }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <User size={18} style={{ color: 'var(--ink-2)' }} />
          <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink-3)', margin: 0 }}>
            Manage your personal profile, appearance, audio, performance, and keyboard shortcuts.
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

      {/* Personal Profile Card */}
      <form onSubmit={handleSaveProfile} style={CARD_STYLE}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--card-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 50,
                height: 50,
                borderRadius: '50%',
                backgroundColor: 'var(--lime)',
                color: '#0A0A0B',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 18,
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
                <h3 style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>{userName}</h3>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: 6,
                    backgroundColor: 'var(--surface-2)',
                    border: '1px solid var(--card-border)',
                    color: 'var(--ink-2)'
                  }}
                >
                  {currentUser?.role}
                </span>
              </div>
              <p style={{ fontSize: 11.5, fontFamily: 'monospace', color: 'var(--ink-3)', margin: '2px 0 0 0' }}>
                {currentUser?.email}
              </p>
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
                onChange={(e) => handleImageUpload(e.target.files?.[0])}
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

      {/* Keyboard Shortcuts Card */}
      <div style={CARD_STYLE}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>KEYBOARD-FIRST</span>
              <h3 style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--ink)', margin: 0, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Keyboard size={15} style={{ color: 'var(--ink-2)' }} />
                <span>Keyboard Shortcuts</span>
              </h3>
            </div>
            <ToggleSwitch
              checked={shortcutsEnabled}
              label="Enable G-Chord Navigation"
              onChange={toggleShortcuts}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {[
              { label: 'Command Palette & Search', keys: ['⌘', 'K'] },
              { label: 'Go to Radar', keys: ['G', 'R'] },
              { label: 'Go to Contracts', keys: ['G', 'C'] },
              { label: 'Go to Reminders', keys: ['G', 'M'] },
              { label: 'Go to Savings', keys: ['G', 'S'] },
              { label: 'Go to Team', keys: ['G', 'T'] },
              { label: 'Close Drawer / Modal', keys: ['Esc'] }
            ].map((item, idx, arr) => (
              <div
                key={item.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 0',
                  borderBottom: idx === arr.length - 1 ? 'none' : '1px solid var(--card-border)'
                }}
              >
                <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink-2)' }}>{item.label}</span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  {item.keys.map((k) => (
                    <KeyCap key={k}>{k}</KeyCap>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
    </motion.div>
  );
}
