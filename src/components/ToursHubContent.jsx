import { useState } from 'react';
import { ArrowLeft, Compass, Play, Sparkles } from 'lucide-react';
import { useAuth } from '../store/authContext.jsx';
import { useRadar } from '../store/radarContext.jsx';
import { startGuidedTour } from './GuidedTour.jsx';
import { haptics } from '../utils/haptics.js';

const TOUR_PREFS_KEY = 'vesper_tour_prefs_v1';

function loadTourPrefs() {
  try {
    const raw = localStorage.getItem(TOUR_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        logoHoldEnabled: parsed.logoHoldEnabled ?? true,
        showKeyboardHints: parsed.showKeyboardHints ?? true
      };
    }
  } catch {
    // ignore storage errors
  }
  return { logoHoldEnabled: true, showKeyboardHints: true };
}

const DETAILED_TOUR_CARDS = [
  {
    id: 'detail:radar',
    view: 'radar',
    title: 'Radar & Exposure',
    stepsCount: 9,
    description: 'Complete walkthrough: Critical deadlines, Up next, This week checklist, Spend at risk, Countdown, Calendar, Owners, Gauge & Table.'
  },
  {
    id: 'detail:contracts',
    view: 'contracts',
    title: 'Contracts Directory',
    stepsCount: 3,
    description: 'Master All Contracts vs. By Team layouts, Add Contract drawer, and Agreement Record actions.'
  },
  {
    id: 'detail:import',
    view: 'import',
    title: 'Bulk CSV Import',
    stepsCount: 1,
    description: 'Upload spreadsheets, download the sample CSV template, map columns, and validate records.'
  },
  {
    id: 'detail:reminders',
    view: 'reminders',
    title: 'Reminders Queue',
    stepsCount: 2,
    description: 'Filter overdue and upcoming notice cutoffs, send owner alerts, and sync calendar deadlines.'
  },
  {
    id: 'detail:savings',
    view: 'savings',
    title: 'Savings & Goals',
    stepsCount: 6,
    description: 'Deep dive into Savings Vault, Breakdown, Annual & Category Goals, Flow Capsules, Categories & History.'
  },
  {
    id: 'detail:profile',
    view: 'profile',
    title: 'Profile & Preferences',
    stepsCount: 1,
    description: 'Customize your personal profile, currency, theme, audio feedback, and keyboard shortcuts.'
  },
  {
    id: 'detail:access',
    view: 'settings',
    adminOnly: true,
    title: 'Team, Roles & Privacy',
    stepsCount: 2,
    description: 'Configure Custom roles, isolate Person A from Person B data, and preview any member live.'
  }
];

export function ToursHubContent({ isEmbedded = false }) {
  const { isAdmin, canAccessPage } = useAuth();
  const { setView } = useRadar();
  const [prefs, setPrefs] = useState(() => loadTourPrefs());

  const updatePref = (key) => {
    setPrefs(prev => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(TOUR_PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    haptics.impactLight();
  };

  const visibleDetailedCards = DETAILED_TOUR_CARDS.filter(card => {
    if (card.adminOnly && !isAdmin) return false;
    return canAccessPage(card.view);
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: isEmbedded ? '100%' : 980, width: '100%' }}>
      {!isEmbedded && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: 12,
                backgroundColor: '#C8F031',
                color: '#111111',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Compass size={17} strokeWidth={2.2} />
            </span>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111111', margin: 0 }}>
                Tours &amp; Guides
              </h2>
              <p style={{ fontSize: 12.5, color: '#8A8A8A', margin: 0 }}>
                Detailed page-by-page walkthroughs and quick tours
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setView('radar')}
            className="btn-secondary"
            style={{ height: 34, padding: '0 14px', fontSize: 12.5 }}
          >
            <ArrowLeft size={14} />
            <span>Back to Radar</span>
          </button>
        </div>
      )}

      {/* Quick Walkthroughs Card */}
      <div
        style={{
          padding: '22px 24px',
          borderRadius: 20,
          backgroundColor: 'var(--surface-1)',
          border: '1px solid var(--card-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: '#365314', backgroundColor: '#ECFCCB', padding: '2px 9px', borderRadius: 999, marginBottom: 6 }}>
            <Sparkles size={11} />
            <span>Quick Overview</span>
          </div>
          <h3 style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--ink)', margin: 0 }}>
            Full Workspace Quick Tours
          </h3>
          <p style={{ fontSize: 12.5, color: 'var(--ink-3)', margin: '3px 0 0 0' }}>
            Fast highlight tour across the core pages for your role.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {isAdmin && (
            <button
              type="button"
              onClick={() => startGuidedTour('admin')}
              className="btn-primary-lime"
              style={{ height: 36, padding: '0 16px', fontSize: 12.5 }}
            >
              <Play size={13} fill="#111111" />
              <span>Admin Quick Tour</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => startGuidedTour('member')}
            className="btn-secondary"
            style={{ height: 36, padding: '0 16px', fontSize: 12.5 }}
          >
            <Play size={13} />
            <span>Member Quick Tour</span>
          </button>
        </div>
      </div>

      {/* Detailed Page-by-Page Tours Grid */}
      <div
        style={{
          padding: '22px 24px',
          borderRadius: 20,
          backgroundColor: 'var(--surface-1)',
          border: '1px solid var(--card-border)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14
        }}
      >
        <div>
          <h3 style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--ink)', margin: 0 }}>
            Detailed Page Tours
          </h3>
          <p style={{ fontSize: 12.5, color: 'var(--ink-3)', margin: '3px 0 0 0' }}>
            Focused walkthroughs explaining each section in depth.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12 }}>
          {visibleDetailedCards.map(card => (
            <div
              key={card.id}
              style={{
                padding: 16,
                borderRadius: 16,
                backgroundColor: '#F6F6F4',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 12
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 14, fontWeight: 700, color: '#111111' }}>
                    <span style={{ width: 7, height: 7, borderRadius: 2, backgroundColor: '#C8F031' }} />
                    <span>{card.title}</span>
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#8A8A8A' }}>
                    {card.stepsCount} steps
                  </span>
                </div>
                <p style={{ fontSize: 12, color: '#6E6E6A', lineHeight: 1.45, margin: '8px 0 0 0' }}>
                  {card.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => startGuidedTour(card.id)}
                style={{
                  height: 32,
                  padding: '0 13px',
                  borderRadius: 999,
                  backgroundColor: '#111111',
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  width: 'fit-content',
                  cursor: 'pointer'
                }}
              >
                <Play size={11} fill="#FFFFFF" />
                <span>Start detailed tour</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Tour Preferences */}
      <div
        style={{
          padding: '18px 24px',
          borderRadius: 20,
          backgroundColor: 'var(--surface-1)',
          border: '1px solid var(--card-border)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12
        }}
      >
        <h3 style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--ink)', margin: 0 }}>
          Tour Preferences
        </h3>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>Vesper Logo Hold Shortcut (1.5s)</div>
            <div style={{ fontSize: 12, color: 'var(--ink-3)' }}>Hover and hold the Vesper logo in the sidebar to open this page anytime.</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={prefs.logoHoldEnabled}
            onClick={() => updatePref('logoHoldEnabled')}
            style={{
              width: 42,
              height: 24,
              borderRadius: 999,
              backgroundColor: prefs.logoHoldEnabled ? '#C8F031' : '#E5E7EB',
              padding: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: prefs.logoHoldEnabled ? 'flex-end' : 'flex-start',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <span style={{ width: 18, height: 18, borderRadius: '50%', backgroundColor: prefs.logoHoldEnabled ? '#111111' : '#FFFFFF' }} />
          </button>
        </div>
      </div>
    </div>
  );
}
