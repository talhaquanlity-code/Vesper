/* eslint-disable react-refresh/only-export-components */
import { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, X, Sparkles } from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useAuth } from '../store/authContext.jsx';
import { prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

const ADMIN_TOUR_STEPS = [
  {
    view: 'radar',
    selector: '[data-tour="radar-spend"]',
    title: 'Spend at Risk & Number Privacy',
    body: 'Track annual renewal exposure across 30/60/90-day windows. Click the Eye icon anytime to mask financial numbers for non-admins.'
  },
  {
    view: 'radar',
    selector: '[data-tour="radar-calendar"]',
    title: 'Decision Calendar',
    body: 'Spot upcoming weekly notice spikes early and filter contracts by Critical, Action, Safe, or Missed urgency.'
  },
  {
    view: 'radar',
    selector: '[data-tour="top-add-contract"]',
    title: 'Add Contract',
    body: 'Click + Add contract anytime to log a new agreement with notice period, billing cycle, owner, and cancellation instructions.'
  },
  {
    view: 'radar',
    selector: '[data-tour="top-search"]',
    title: 'Global Quick Search (⌘K)',
    body: 'Press ⌘K or click here to jump to any vendor, contract, or page across the workspace in milliseconds.'
  },
  {
    view: 'radar',
    selector: '[data-tour="top-notifications"]',
    title: 'Notifications & Admin Activity',
    body: 'Review urgent deadlines plus Admin-only team activity, contract changes, and security alerts. Click Mark all read to clear the badge.'
  },
  {
    view: 'radar',
    selector: '[data-tour="top-profile"]',
    title: 'Personal Profile & Preferences',
    body: 'Click your avatar to update your profile, currency, theme, audio feedback, and keyboard shortcut preferences.'
  },
  {
    view: 'contracts',
    selector: '[data-tour="contracts-controls"]',
    title: 'Contracts Directory & By Team',
    body: 'Switch between All Contracts and By Team (collapsed by default), bulk-select agreements, or click any row to renew, renegotiate, or cancel.'
  },
  {
    view: 'import',
    selector: '[data-tour="import-workflow"]',
    title: 'Bulk CSV Import',
    body: 'Upload a CSV spreadsheet, map columns to Vesper fields, validate dates, and bulk-import dozens of contracts in seconds.'
  },
  {
    view: 'reminders',
    selector: '[data-tour="reminders-kpis"]',
    title: 'Renewal Reminders Queue',
    body: 'Filter overdue, this-week, and upcoming notice alerts, send owner reminders, or export calendar (.ics) deadlines.'
  },
  {
    view: 'savings',
    selector: '[data-tour="savings-hero"]',
    title: 'Savings Vault & Quick Logging',
    body: 'Measure preserved capital from cancellations and rate cuts, log verified savings directly, or export a clean CSV audit.'
  },
  {
    view: 'savings',
    selector: '[data-tour="savings-goal"]',
    title: 'Annual & Category Goals',
    body: 'Track progress toward your annual savings target. Click any category track below the gauge to inspect its individual goal.'
  },
  {
    view: 'team',
    selector: '[data-tour="team-header"]',
    title: 'Team & Custom Roles',
    body: 'Invite members, accept pending invitations, assign built-in or Custom roles, and manage workspace seats.'
  },
  {
    view: 'settings',
    selector: '[data-tour="settings-nav"]',
    title: 'Admin Access & Privacy Control',
    body: "Open Access & Privacy to choose which pages each member can open, isolate Person A from Person B's contracts, and preview any member live."
  },
  {
    view: 'settings',
    selector: '[data-tour="settings-tours"]',
    title: 'More Detailed Tours',
    body: 'Need a deeper walkthrough? Open Tours & Guides right here in Settings anytime for page-by-page detailed tours and tour preferences.'
  }
];

const MEMBER_TOUR_STEPS = [
  {
    view: 'radar',
    selector: '[data-tour="radar-spend"]',
    title: 'Your Renewal Radar',
    body: 'Monitor your assigned contracts and upcoming notice deadlines across 30, 60, and 90-day windows.'
  },
  {
    view: 'radar',
    selector: '[data-tour="radar-calendar"]',
    title: 'Notice Timeline',
    body: 'See when your renewal notice cutoffs land each week so you can act before contracts auto-renew.'
  },
  {
    view: 'radar',
    selector: '[data-tour="top-add-contract"]',
    title: 'Add Contract',
    body: 'When permitted for your role, click + Add contract to add a new vendor agreement and set its notice deadline.'
  },
  {
    view: 'radar',
    selector: '[data-tour="top-search"]',
    title: 'Instant Search (⌘K)',
    body: 'Press ⌘K or click here to quickly find your contracts or switch between permitted pages.'
  },
  {
    view: 'radar',
    selector: '[data-tour="top-notifications"]',
    title: 'Deadline Alerts',
    body: 'Check due notice reminders here anytime and click any alert to open the contract details.'
  },
  {
    view: 'radar',
    selector: '[data-tour="top-profile"]',
    title: 'Your Profile & Preferences',
    body: 'Click your initials to customize your personal profile, display currency, theme, and keyboard shortcuts.'
  },
  {
    view: 'contracts',
    selector: '[data-tour="contracts-controls"]',
    title: 'Your Contracts',
    body: 'Browse your agreements in row or box layout and open any contract drawer to review notice instructions or log a decision.'
  },
  {
    view: 'import',
    selector: '[data-tour="import-workflow"]',
    title: 'Bulk CSV Import',
    body: 'Upload a CSV file or download the sample template to import multiple contracts at once.'
  },
  {
    view: 'reminders',
    selector: '[data-tour="reminders-kpis"]',
    title: 'Upcoming Reminders',
    body: 'Stay ahead of overdue and this-week notice deadlines so nothing auto-renews by surprise.'
  },
  {
    view: 'savings',
    selector: '[data-tour="savings-hero"]',
    title: 'Savings Impact',
    body: 'Track capital saved from cancellations and renegotiations, and view progress toward your team goals.'
  },
  {
    view: 'radar',
    selector: '[data-tour="vesper-logo"]',
    title: 'Detailed Page Tours',
    body: 'Want a deeper walkthrough of each page? Hover over the Vesper logo and hold for 1.5 seconds to open the Detailed Tours Hub.'
  }
];

const DETAILED_TOURS = {
  'detail:radar': [
    {
      view: 'radar',
      selector: '[data-tour="radar-critical"]',
      title: 'Critical Deadlines Counter',
      body: 'Shows contracts within 14 days of their notice cutoff. Click the arrow to filter directly to Critical contracts.'
    },
    {
      view: 'radar',
      selector: '[data-tour="radar-upnext"]',
      title: 'Up Next Queue',
      body: 'Lists your 5 soonest upcoming notice deadlines. Click any vendor row to open its full Agreement Record drawer.'
    },
    {
      view: 'radar',
      selector: '[data-tour="radar-thisweek"]',
      title: 'This Week Checklist',
      body: 'Use the left/right arrows to step week-by-week and track which contracts still need a renewal decision.'
    },
    {
      view: 'radar',
      selector: '[data-tour="radar-spend"]',
      title: 'Spend at Risk & Windows',
      body: 'Switch between 30d, 60d, and 90d notice windows to see cumulative renewal exposure. Admins can toggle the Eye icon to mask figures for non-admins.'
    },
    {
      view: 'radar',
      selector: '[data-tour="radar-kpi-next"]',
      title: 'Next Deadline Countdown',
      body: 'Highlights the single closest contract deadline and value at stake, with 1-click buttons to decide or open Reminders.'
    },
    {
      view: 'radar',
      selector: '[data-tour="radar-calendar"]',
      title: 'Decision Calendar & Urgency',
      body: 'Weekly bars highlight upcoming notice clusters. Click Critical, Action, Safe, or Missed pills to filter both the calendar and the table.'
    },
    {
      view: 'radar',
      selector: '[data-tour="radar-owners"]',
      title: 'Owners Workload',
      body: 'See contract counts, total exposure, and critical/action status per contract owner.'
    },
    {
      view: 'radar',
      selector: '[data-tour="radar-gauge"]',
      title: 'Decisions Made Gauge',
      body: 'Tracks what percentage of contracts in the active window already have a recorded decision.'
    },
    {
      view: 'radar',
      selector: '[data-tour="radar-table"]',
      title: 'Contracts Quick Table',
      body: 'Search, multi-select, or open the ••• menu for fast Renew +1 yr or Mark In Review actions.'
    }
  ],
  'detail:contracts': [
    {
      view: 'contracts',
      selector: '[data-tour="contracts-controls"]',
      title: 'All Contracts vs. By Team',
      body: 'Toggle between the flat directory and By Team (collapsed by default), and switch between Rows or Boxes view.'
    },
    {
      view: 'contracts',
      selector: '[data-tour="top-add-contract"]',
      title: 'Create New Contract',
      body: 'Add individual agreements anytime via the + Add contract drawer.'
    },
    {
      view: 'contracts',
      selector: '[data-tour="top-search"]',
      title: 'Instant Contract Lookup',
      body: 'Click any contract row to open its Agreement Record drawer where you can edit terms, attach PDFs, or serve a cancellation notice.'
    }
  ],
  'detail:reminders': [
    {
      view: 'reminders',
      selector: '[data-tour="reminders-kpis"]',
      title: 'Urgency KPI Strip',
      body: 'Click Overdue, Due this week, Next 30 days, or Notified to filter your notice cadence queue immediately.'
    },
    {
      view: 'reminders',
      selector: '[data-tour="top-notifications"]',
      title: 'Alert Sync & Bell Center',
      body: 'Due reminders automatically sync to your header bell and startup briefing so no notice window slips by.'
    }
  ],
  'detail:savings': [
    {
      view: 'savings',
      selector: '[data-tour="savings-hero"]',
      title: 'Savings Vault & Quick Actions',
      body: 'View total capital preserved, toggle number privacy with the Eye button, log a new saving directly, or export a CSV audit.'
    },
    {
      view: 'savings',
      selector: '[data-tour="savings-breakdown"]',
      title: 'Resolution Breakdown',
      body: 'Compares full non-renewal exits (Cancelled) against rate & seat reductions (Renegotiated) with a proportional bar.'
    },
    {
      view: 'savings',
      selector: '[data-tour="savings-goal"]',
      title: 'Annual & Category Goals',
      body: 'Click any category track (SaaS, Retainers, Infra & Lease) below the dark arc gauge to inspect its individual progress, or click the sliders icon to customize targets.'
    },
    {
      view: 'savings',
      selector: '[data-tour="savings-flow"]',
      title: 'Monthly Savings Flow',
      body: 'Inspect 6-month realized savings capsules and switch between All, Exits, and Rate cuts.'
    },
    {
      view: 'savings',
      selector: '[data-tour="savings-category"]',
      title: 'By Category & Opportunities',
      body: 'Click any category tile to filter the History table below, or act on Next Opportunities to log quick wins.'
    },
    {
      view: 'savings',
      selector: '[data-tour="savings-history"]',
      title: 'Searchable Savings History',
      body: 'Filter by Cancelled, Renegotiated, or Renewed and click any row to inspect the underlying contract record.'
    }
  ],
  'detail:import': [
    {
      view: 'import',
      selector: '[data-tour="import-workflow"]',
      title: '3-Step CSV Bulk Import',
      body: 'Download the sample CSV template, upload your spreadsheet, map columns to Vesper fields, and validate every row before importing.'
    }
  ],
  'detail:profile': [
    {
      view: 'profile',
      selector: '[data-tour="profile-main"]',
      title: 'Personal Profile & Workspace Preferences',
      body: 'Update your display name, avatar, default currency, light/dark theme, sound effects, performance mode, and keyboard shortcuts.'
    }
  ],
  'detail:access': [
    {
      view: 'team',
      selector: '[data-tour="team-header"]',
      title: 'Team & Custom Roles',
      body: 'Invite new members, accept pending invitations, and assign built-in or Custom roles.'
    },
    {
      view: 'settings',
      selector: '[data-tour="settings-nav"]',
      title: 'Access & Privacy Matrix',
      body: 'Control which pages each member can open, isolate Person A from seeing Person B’s contracts, and preview any member live.'
    }
  ]
};

export function startGuidedTour(mode = 'admin') {
  window.dispatchEvent(new CustomEvent('vesper:start-tour', { detail: { mode } }));
}

export function GuidedTour() {
  const { activeView, setView } = useRadar();
  const { canAccessPage } = useAuth();
  const isReduced = prefersReducedMotion();

  const [isOpen, setIsOpen] = useState(false);
  const [tourMode, setTourMode] = useState('admin');
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState(null);

  const steps = useMemo(() => {
    if (DETAILED_TOURS[tourMode]) {
      return DETAILED_TOURS[tourMode];
    }
    const raw = tourMode === 'member' ? MEMBER_TOUR_STEPS : ADMIN_TOUR_STEPS;
    const filtered = tourMode === 'member' ? raw.filter(s => canAccessPage(s.view)) : raw;
    return filtered.length > 0 ? filtered : raw;
  }, [tourMode, canAccessPage]);

  const currentStep = steps[stepIndex] || steps[0];

  const closeTour = useCallback(() => {
    setIsOpen(false);
    setRect(null);
    haptics.impactLight();
  }, []);

  const goNext = useCallback(() => {
    if (stepIndex >= steps.length - 1) {
      closeTour();
    } else {
      setStepIndex(i => i + 1);
      haptics.impactLight();
    }
  }, [stepIndex, steps.length, closeTour]);

  const goPrev = useCallback(() => {
    if (stepIndex > 0) {
      setStepIndex(i => i - 1);
      haptics.impactLight();
    }
  }, [stepIndex]);

  // Listen for global start-tour events
  useEffect(() => {
    const handler = (e) => {
      const mode = e.detail?.mode || 'admin';
      setTourMode(mode);
      setStepIndex(0);
      setIsOpen(true);
      haptics.impactMedium();
    };
    window.addEventListener('vesper:start-tour', handler);
    return () => window.removeEventListener('vesper:start-tour', handler);
  }, []);

  // Keyboard navigation: Left, Right, Enter, Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeTour();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeTour, goNext, goPrev]);

  // Navigate to step's view & measure target element
  useEffect(() => {
    if (!isOpen || !currentStep) return;

    if (activeView !== currentStep.view) {
      setView(currentStep.view);
    }

    let cancelled = false;
    let pollTimer = null;
    const startedAt = Date.now();

    const measure = () => {
      if (cancelled) return;
      const el = document.querySelector(currentStep.selector);
      if (el) {
        const box = el.getBoundingClientRect();
        if (box.width > 0 && box.height > 0) {
          const pad = 8;
          setRect({
            top: Math.max(8, box.top - pad),
            left: Math.max(8, box.left - pad),
            width: box.width + pad * 2,
            height: box.height + pad * 2
          });
          return true;
        }
      }
      return false;
    };

    const tryFindAndScroll = () => {
      if (cancelled) return;
      const el = document.querySelector(currentStep.selector);
      if (el) {
        const box = el.getBoundingClientRect();
        if (box.width > 0 && box.height > 0) {
          el.scrollIntoView({ behavior: isReduced ? 'auto' : 'smooth', block: 'center' });
          setTimeout(measure, 180);
          return;
        }
      }
      if (Date.now() - startedAt < 800) {
        pollTimer = setTimeout(tryFindAndScroll, 60);
      } else {
        setRect(null);
      }
    };

    tryFindAndScroll();

    const onReflow = () => measure();
    window.addEventListener('resize', onReflow);
    window.addEventListener('scroll', onReflow, true);

    return () => {
      cancelled = true;
      if (pollTimer) clearTimeout(pollTimer);
      window.removeEventListener('resize', onReflow);
      window.removeEventListener('scroll', onReflow, true);
    };
  }, [isOpen, currentStep, activeView, setView, isReduced]);

  if (!isOpen || !currentStep) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const cardWidth = Math.min(340, vw - 32);

  let cardTop = Math.round(vh / 2 - 110);
  let cardLeft = Math.round(vw / 2 - cardWidth / 2);

  if (rect) {
    const spaceBelow = vh - (rect.top + rect.height);
    const spaceAbove = rect.top;
    if (spaceBelow >= 210) {
      cardTop = rect.top + rect.height + 14;
      cardLeft = Math.min(Math.max(16, rect.left), vw - cardWidth - 16);
    } else if (spaceAbove >= 210) {
      cardTop = Math.max(16, rect.top - 204);
      cardLeft = Math.min(Math.max(16, rect.left), vw - cardWidth - 16);
    } else if (rect.left + rect.width + cardWidth + 24 < vw) {
      cardTop = Math.min(Math.max(16, rect.top), vh - 210);
      cardLeft = rect.left + rect.width + 16;
    } else {
      cardTop = Math.min(Math.max(16, rect.top), vh - 210);
      cardLeft = Math.max(16, rect.left - cardWidth - 16);
    }
  }

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1350,
        pointerEvents: 'auto'
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Guided product tour"
    >
      {/* Dimmed Backdrop with SVG Spotlight Cutout */}
      <svg
        width="100%"
        height="100%"
        style={{ position: 'absolute', inset: 0, display: 'block' }}
        onClick={closeTour}
      >
        <defs>
          <mask id="vesper-tour-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {rect && (
              <motion.rect
                initial={false}
                animate={{
                  x: rect.left,
                  y: rect.top,
                  width: rect.width,
                  height: rect.height
                }}
                transition={{ duration: isReduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                rx="20"
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(17, 17, 17, 0.56)"
          mask="url(#vesper-tour-mask)"
        />
      </svg>

      {/* Crisp Lime Highlight Ring */}
      {rect && (
        <motion.div
          initial={false}
          animate={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height
          }}
          transition={{ duration: isReduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
          style={{
            position: 'absolute',
            borderRadius: 20,
            border: '2px solid #C8F031',
            boxShadow: '0 0 0 4px rgba(200, 240, 49, 0.18)',
            pointerEvents: 'none'
          }}
        />
      )}

      {/* Minimal Floating Popover Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${tourMode}-${stepIndex}`}
          initial={isReduced ? false : { opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={isReduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            top: cardTop,
            left: cardLeft,
            width: cardWidth,
            backgroundColor: '#FFFFFF',
            borderRadius: 22,
            padding: '18px 20px',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.26)',
            border: '1px solid #E8E8E4',
            color: '#111111',
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: 999,
                backgroundColor: '#ECFCCB',
                color: '#365314'
              }}
            >
              <Sparkles size={11} />
              <span>
                {tourMode === 'member'
                  ? 'Member Tour'
                  : tourMode.startsWith('detail:')
                  ? 'Detailed Tour'
                  : 'Admin Tour'}{' '}
                · {stepIndex + 1}/{steps.length}
              </span>
            </span>

            <button
              type="button"
              onClick={closeTour}
              aria-label="Close tour"
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                backgroundColor: '#F4F4F2',
                color: '#111111',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={13} />
            </button>
          </div>

          <div>
            <h3 style={{ fontSize: 15.5, fontWeight: 700, color: '#111111', margin: 0, letterSpacing: '-0.01em' }}>
              {currentStep.title}
            </h3>
            <p style={{ fontSize: 12.5, color: '#6E6E6A', lineHeight: 1.45, margin: '6px 0 0 0' }}>
              {currentStep.body}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
            <span style={{ fontSize: 11, color: '#8A8A8A' }}>
              Use ← → keys
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {stepIndex > 0 && (
                <button
                  type="button"
                  onClick={goPrev}
                  style={{
                    height: 32,
                    padding: '0 12px',
                    borderRadius: 999,
                    backgroundColor: '#F4F4F2',
                    color: '#111111',
                    fontSize: 12,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    cursor: 'pointer'
                  }}
                >
                  <ArrowLeft size={13} />
                  <span>Back</span>
                </button>
              )}

              <button
                type="button"
                onClick={goNext}
                style={{
                  height: 32,
                  padding: '0 14px',
                  borderRadius: 999,
                  backgroundColor: '#111111',
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  cursor: 'pointer'
                }}
              >
                <span>{stepIndex >= steps.length - 1 ? 'Finish' : 'Next'}</span>
                {stepIndex < steps.length - 1 && <ArrowRight size={13} />}
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>,
    document.body
  );
}
