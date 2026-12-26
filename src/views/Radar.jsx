import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Search,
  ArrowUpRight,
  ArrowRight,
  Bell,
  Plus,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  MoreHorizontal,
  Check,
  TrendingUp,
  Lock,
  Eye,
  EyeOff
} from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { useAuth } from '../store/authContext.jsx';
import { spendAtRisk, contractsAtRisk } from '../engine/calculations.js';
import { parseUTCDate, addCalendarDays } from '../engine/dateUtils.js';
import { prefersReducedMotion } from '../lib/motion/tokens.js';
import { Tooltip } from '../components/ui/Tooltip.jsx';
import { haptics } from '../utils/haptics.js';
import '../styles/radarBento.css';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatShortDate(dateStr) {
  const d = parseUTCDate(dateStr);
  if (!d) return dateStr || '—';
  return `${d.getUTCDate()} ${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function formatCompactK(val, symbol) {
  if (val >= 1000) {
    return `${symbol}${Math.round(val / 1000)}k`;
  }
  return `${symbol}${Math.round(val)}`;
}

export function Radar({ onOpenAddDrawer }) {
  const {
    headlineMetrics,
    riskWindow,
    setRiskWindow,
    filteredContracts,
    selectContract,
    setView,
    resolveRenew,
    resolveInReview,
    seedDemoData,
    isLoadingWorkspaceData,
    today
  } = useRadar();

  const { convert, symbol, format } = useCurrency();
  const { shouldBlurName, isAdmin, canViewNumbers, accessPolicy, setHideNumbersGlobal } = useAuth();
  const isReduced = prefersReducedMotion();

  const [tierFilter, setTierFilter] = useState('All'); // 'All' | 'Critical' | 'Action' | 'Safe' | 'Missed'
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredWeek, setHoveredWeek] = useState(null);
  const [weekCursor, setWeekCursor] = useState(0); // For "This week" prev/next arrows
  const [selectedIds, setSelectedIds] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [windowPulse, setWindowPulse] = useState(0);

  const activeContracts = useMemo(() => {
    return filteredContracts
      .filter(c => c.status === 'Active' || c.status === 'In Review')
      .sort((a, b) => (a.days_until_notice ?? 9999) - (b.days_until_notice ?? 9999));
  }, [filteredContracts]);

  const criticalContracts = useMemo(() => {
    return activeContracts.filter(c => c.urgency_tier === 'Critical');
  }, [activeContracts]);

  const missedContracts = useMemo(() => {
    return activeContracts.filter(c => c.days_until_notice < 0);
  }, [activeContracts]);

  const monthlyRecurringSpend = useMemo(() => {
    return activeContracts.reduce((sum, c) => sum + (c.monthly_equivalent || 0), 0);
  }, [activeContracts]);

  const nextCriticalDate = criticalContracts.length > 0
    ? formatShortDate(criticalContracts[0].drop_dead_date)
    : 'None pending';

  // Window tiles (30d / 60d / 90d) computed via engine
  const windowTiles = useMemo(() => {
    return [30, 60, 90].map(w => ({
      days: w,
      amount: spendAtRisk(filteredContracts, w, today),
      count: contractsAtRisk(filteredContracts, w, today).length
    }));
  }, [filteredContracts, today]);

  // "This week" checklist items (weekCursor * 7 .. weekCursor * 7 + 6, fallback to soonest 4 if empty)
  const weekChecklist = useMemo(() => {
    const minD = weekCursor * 7;
    const maxD = minD + 6;
    const inWeek = filteredContracts
      .filter(c => c.days_until_notice >= minD && c.days_until_notice <= maxD)
      .slice(0, 4);
    if (inWeek.length > 0) return inWeek;
    return filteredContracts.slice(0, 4);
  }, [filteredContracts, weekCursor]);

  // 17 weekly bars (-2..14)
  const weeklyBars = useMemo(() => {
    const bars = [];
    let lastMonth = null;
    for (let w = -2; w <= 14; w++) {
      const minD = w * 7;
      const maxD = (w + 1) * 7 - 1;
      const weekDateStr = addCalendarDays(today, minD);
      const weekDate = parseUTCDate(weekDateStr);
      const monthName = weekDate ? SHORT_MONTHS[weekDate.getUTCMonth()] : '';
      const showMonth = monthName && monthName !== lastMonth;
      if (monthName) lastMonth = monthName;

      const weekContracts = activeContracts.filter(
        c => c.days_until_notice >= minD && c.days_until_notice <= maxD
      );
      const total = weekContracts.reduce((sum, c) => sum + (c.annualized_value || 0), 0);
      const hasCritical = weekContracts.some(c => c.urgency_tier === 'Critical');

      bars.push({
        weekOffset: w,
        isPast: w < 0,
        isCurrent: w === 0,
        hasCritical,
        total,
        monthLabel: showMonth ? monthName : ''
      });
    }
    const maxVal = Math.max(...bars.map(b => b.total), 10000);
    return { bars, maxVal };
  }, [activeContracts, today]);

  // Row 3: Owners summary (top 4)
  const ownerRows = useMemo(() => {
    const map = {};
    activeContracts.forEach(c => {
      const name = c.owner_name || 'Unassigned';
      if (!map[name]) {
        map[name] = { name, count: 0, total: 0, critical: 0, action: 0 };
      }
      map[name].count += 1;
      map[name].total += (c.annualized_value || 0);
      if (c.urgency_tier === 'Critical' || c.days_until_notice < 0) map[name].critical += 1;
      else if (c.urgency_tier === 'Action Window') map[name].action += 1;
    });
    return Object.values(map).sort((a, b) => b.total - a.total).slice(0, 5);
  }, [activeContracts]);

  // Row 3: Decisions Made gauge (contracts in current window by decision status)
  const gaugeStats = useMemo(() => {
    const inWin = filteredContracts.filter(
      c => c.days_until_notice >= -14 && c.days_until_notice <= riskWindow
    );
    const decided = inWin.filter(c => c.status === 'Cancelled' || c.status === 'Renewed' || c.status === 'In Review').length;
    const action = inWin.filter(c => c.status === 'Active' && c.urgency_tier === 'Action Window').length;
    const pending = Math.max(0, inWin.length - decided - action);
    const total = Math.max(1, decided + action + pending);
    const decidedPct = Math.round((decided / total) * 100);
    return { decided, action, pending, total, decidedPct };
  }, [filteredContracts, riskWindow]);

  // Next deadline for dark Time Tracker card
  const nextUpcoming = useMemo(() => {
    return activeContracts.find(c => c.days_until_notice >= 0) || activeContracts[0] || null;
  }, [activeContracts]);

  const nextCountdown = useMemo(() => {
    if (!nextUpcoming) return { main: '0d 00h', mins: '00m' };
    const d = Math.max(0, nextUpcoming.days_until_notice || 0);
    return { main: `${d}d 04h`, mins: '22m' };
  }, [nextUpcoming]);

  // Row 4: Contracts Table (top 5 matching filter + search)
  const tableContracts = useMemo(() => {
    let list = activeContracts;
    if (tierFilter !== 'All') {
      const mapTier = {
        Critical: 'Critical',
        Action: 'Action Window',
        Safe: 'Safe',
        Missed: 'Missed'
      };
      const target = mapTier[tierFilter] || tierFilter;
      list = list.filter(c => c.urgency_tier === target);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(c =>
        c.vendor_name?.toLowerCase().includes(q) ||
        c.contract_name?.toLowerCase().includes(q) ||
        c.owner_name?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [activeContracts, tierFilter, searchQuery]);

  const handleExportCSV = () => {
    const headers = ['Vendor', 'Contract', 'Notice Date', 'Days Left', 'Owner', 'Annual Value'];
    const rows = activeContracts.map(c => [
      `"${(c.vendor_name || '').replace(/"/g, '""')}"`,
      `"${(c.contract_name || '').replace(/"/g, '""')}"`,
      c.drop_dead_date || '',
      c.days_until_notice ?? '',
      `"${(c.owner_name || '').replace(/"/g, '""')}"`,
      Math.round(c.annualized_value || 0)
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vesper_radar_${today}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    haptics.impactMedium();
  };

  const cardMotion = (idx) =>
    isReduced
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.28, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }
        };

  const atRiskDisplay = canViewNumbers ? Math.round(convert(headlineMetrics.atRiskSum)).toLocaleString() : '••••';
  const monthlyDisplay = canViewNumbers ? Math.round(convert(monthlyRecurringSpend)).toLocaleString() : '••••';
  const lockedDisplay = canViewNumbers ? Math.round(convert(headlineMetrics.lockedInSpend)).toLocaleString() : '••••';

  const symLen = symbol.trim().length;
  const heroLen = symLen + atRiskDisplay.length;
  const monthlyLen = symLen + monthlyDisplay.length;
  const lockedLen = symLen + lockedDisplay.length;

  const heroFontSize = heroLen >= 12 ? 'clamp(22px, 2.1vw, 31px)' : heroLen >= 10 ? 'clamp(26px, 2.6vw, 38px)' : 'clamp(34px, 3.6vw, 52px)';
  const monthlyFontSize = monthlyLen >= 11 ? 18 : monthlyLen >= 9 ? 22 : 30;
  const lockedFontSize = lockedLen >= 11 ? 16 : lockedLen >= 9 ? 19 : 24;
  const activeWeekOffset = hoveredWeek !== null ? hoveredWeek : 0;

  // SVG Half-Donut Gauge Math (r=76, circumference = pi*76 = 238.76)
  const r = 76;
  const halfCirc = Math.PI * r;
  const decidedLen = (gaugeStats.decided / gaugeStats.total) * halfCirc;
  const actionLen = (gaugeStats.action / gaugeStats.total) * halfCirc;

  return (
    <div className="radar-v3-root">
      {/* Slim 40px Toolbar */}
      <div className="rv3-toolbar">
        <div className="rv3-toolbar-meta">
          Next {riskWindow} days · {activeContracts.length} contracts
        </div>

        <div className="rv3-toolbar-actions">
          <div className="rv3-pill-36" style={{ backgroundColor: '#FFFFFF', color: 'var(--ink)' }}>
            <Calendar size={14} strokeWidth={1.8} color="var(--text-3)" />
            <span>Next {riskWindow} days</span>
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="rv3-pill-36"
            style={{ backgroundColor: 'var(--ink)', color: '#FFFFFF', cursor: 'pointer' }}
          >
            <span>Export</span>
            <ArrowUpRight size={14} strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Main 12-Col Grid: Left Column (3 cols, Rows 1-3) + Right Area (9 cols) */}
      <div className="rv3-main-grid">
        {/* LEFT COLUMN (3 cols) */}
        <div className="rv3-left-col">
          {/* a) Critical deadlines stat card (~150px) */}
          <motion.section {...cardMotion(0)} data-tour="radar-critical" className="rv3-card rv3-card-critical" style={{ minHeight: 150, justifyContent: 'space-between' }}>
            <div className="rv3-card-header" style={{ marginBottom: 8 }}>
              <h2 className="rv3-card-title">
                <span className="rv3-lime-sq" />
                <span>Critical deadlines</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  setTierFilter('Critical');
                  haptics.impactLight();
                }}
                className="rv3-circle-btn"
                style={{ width: 36, height: 36 }}
                aria-label="Filter critical deadlines"
              >
                <ArrowUpRight size={15} />
              </button>
            </div>

            <div>
              <div className="rv3-num-left" style={{ color: '#F43F5E' }}>
                {criticalContracts.length}
              </div>
              <div className="rv3-muted" style={{ marginTop: 6 }}>
                Next: {nextCriticalDate}
              </div>
              <motion.button
                key={windowPulse}
                type="button"
                onClick={() => {
                  haptics.impactLight();
                  setView('contracts');
                }}
                initial={windowPulse > 0 && !isReduced ? { scale: 0.97 } : false}
                animate={windowPulse > 0 && !isReduced ? { x: [0, -4, 4, -2, 2, 0], scale: [0.97, 1.03, 1] } : {}}
                transition={{ duration: 0.38, ease: 'easeOut' }}
                style={{
                  marginTop: 8,
                  padding: '4px 10px',
                  borderRadius: 999,
                  backgroundColor: '#F2F2EF',
                  border: '1px solid #E6E6E3',
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: 'var(--ink)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  whiteSpace: 'nowrap',
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  textDecoration: 'underline',
                  textUnderlineOffset: 2,
                  cursor: 'pointer'
                }}
              >
                {headlineMetrics.atRiskCount} contracts need a decision
              </motion.button>
            </div>
          </motion.section>

          {/* b) Up next list card */}
          <motion.section {...cardMotion(1)} data-tour="radar-upnext" className="rv3-card rv3-card-upnext">
            <div className="rv3-card-header">
              <h2 className="rv3-card-title">
                <span className="rv3-lime-sq" />
                <span>Up next</span>
              </h2>
              <button
                type="button"
                onClick={() => onOpenAddDrawer?.()}
                className="rv3-outline-pill"
              >
                <Plus size={12} />
                <span>New</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {activeContracts.slice(0, 5).map(c => {
                const days = c.days_until_notice;
                const isUrgent = days <= 14;
                return (
                  <div
                    key={c.id}
                    onClick={() => selectContract(c.id)}
                    style={{
                      height: 50,
                      padding: '0 10px',
                      borderRadius: 12,
                      backgroundColor: '#F6F6F4',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 9,
                          backgroundColor: 'var(--inset)',
                          color: 'var(--ink)',
                          fontSize: 12,
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {(c.vendor_name || 'V')[0].toUpperCase()}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink)', lineHeight: 1.25, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {c.vendor_name}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-3)', whiteSpace: 'nowrap' }}>
                          {formatShortDate(c.drop_dead_date)}
                        </div>
                      </div>
                    </div>

                    <span
                      className="rv3-chip"
                      style={{
                        height: 22,
                        padding: '0 8px',
                        fontSize: 11,
                        backgroundColor: isUrgent ? '#FDECEF' : 'var(--inset)',
                        color: isUrgent ? '#E11D48' : 'var(--ink)',
                        flexShrink: 0
                      }}
                    >
                      {days < 0 ? `${Math.abs(days)}d ago` : `${days}d`}
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.section>

          {/* c) This week checklist card (stretches flex: 1 to align with Row 3 bottom) */}
          <motion.section {...cardMotion(2)} data-tour="radar-thisweek" className="rv3-card rv3-card-thisweek" style={{ flex: 1, justifyContent: 'space-between' }}>
            <div>
              <div className="rv3-card-header">
                <h2 className="rv3-card-title">
                  <span className="rv3-lime-sq" />
                  <span>This week</span>
                </h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    type="button"
                    onClick={() => setWeekCursor(w => w - 1)}
                    className="rv3-circle-btn"
                    style={{ width: 28, height: 28 }}
                    aria-label="Previous week"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeekCursor(w => w + 1)}
                    className="rv3-circle-btn"
                    style={{ width: 28, height: 28 }}
                    aria-label="Next week"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {weekChecklist.map(c => {
                  const isDecided = c.status === 'Cancelled' || c.status === 'Renewed' || c.status === 'In Review';
                  const actionLabel = c.status === 'Cancelled'
                    ? 'Cancel'
                    : c.status === 'Renewed'
                    ? 'Renew'
                    : c.status === 'In Review'
                    ? 'Renegotiate'
                    : 'Decide';

                  return (
                    <div
                      key={c.id}
                      onClick={() => selectContract(c.id)}
                      style={{
                        height: 42,
                        display: 'grid',
                        gridTemplateColumns: '18px minmax(0, 1fr) auto auto',
                        alignItems: 'center',
                        gap: 8,
                        padding: '0 10px',
                        borderRadius: 12,
                        backgroundColor: '#F6F6F4',
                        cursor: 'pointer'
                      }}
                    >
                      <span
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: 5,
                          backgroundColor: isDecided ? 'var(--ink)' : '#FFFFFF',
                          border: isDecided ? '1.5px solid var(--ink)' : '1.5px solid var(--line)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {isDecided && <Check size={11} color="#FFFFFF" strokeWidth={2.5} />}
                      </span>

                      <span
                        style={{
                          fontSize: 14,
                          fontWeight: 500,
                          color: isDecided ? 'var(--text-3)' : 'var(--ink)',
                          textDecoration: isDecided ? 'line-through' : 'none',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {c.vendor_name}
                      </span>

                      <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{actionLabel}</span>

                      <span className="rv3-chip" style={{ backgroundColor: '#FFFFFF', border: '1px solid #EAEAE7', color: 'var(--ink)' }}>
                        {canViewNumbers ? formatCompactK(convert(c.annualized_value || 0), symbol) : `${symbol}•••`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
              <button
                type="button"
                onClick={() => setView('reminders')}
                style={{ background: 'none', border: 'none', fontSize: 13, fontWeight: 500, color: 'var(--ink)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <span>More</span>
                <ArrowUpRight size={13} />
              </button>
            </div>
          </motion.section>
        </div>

        {/* RIGHT AREA (9 cols) */}
        <div className="rv3-right-col">
          {/* ROW 1 — HERO: Spend at risk (4) + 2x2 KPIs (5) */}
          <div className="rv3-row-1-hero">
            {/* a) Spend at risk (Finexy style) */}
            <motion.section {...cardMotion(3)} data-tour="radar-spend" className="rv3-card rv3-card-spend" style={{ justifyContent: 'space-between', gap: 14 }}>
              <div>
                <div className="rv3-card-header">
                  <h2 className="rv3-card-title">
                    <span className="rv3-lime-sq" />
                    <span>Spend at risk</span>
                  </h2>
                  {isAdmin && (
                    <Tooltip content={accessPolicy.hideNumbersGlobal ? 'Hidden from non-admins (click to reveal)' : 'Hide numbers from non-admins'}>
                      <button
                        type="button"
                        onClick={() => {
                          setHideNumbersGlobal(!accessPolicy.hideNumbersGlobal);
                          haptics.impactLight();
                        }}
                        className="rv3-circle-btn"
                        style={{
                          width: 30,
                          height: 30,
                          ...(accessPolicy.hideNumbersGlobal
                            ? { backgroundColor: '#111111', color: '#C8F031', borderColor: '#111111' }
                            : {})
                        }}
                        aria-label="Toggle number visibility for non-admins"
                      >
                        {accessPolicy.hideNumbersGlobal ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                    </Tooltip>
                  )}
                </div>

                <Tooltip content={!canViewNumbers ? 'Hidden by workspace Admin' : undefined}>
                  <div className="rv3-num-hero" style={{ fontSize: heroFontSize, maxWidth: '100%' }}>
                    <span className="rv3-curr">{symbol}</span>
                    <span>{atRiskDisplay}</span>
                  </div>
                </Tooltip>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => {
                    setTierFilter('Critical');
                    haptics.impactLight();
                  }}
                  style={{
                    height: 44,
                    borderRadius: 999,
                    border: 'none',
                    backgroundColor: 'var(--ink)',
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Review critical
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  style={{
                    height: 44,
                    borderRadius: 999,
                    border: '1px solid #E6E6E3',
                    backgroundColor: '#F2F2EF',
                    color: 'var(--ink)',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Export
                </button>
              </div>

              {/* Windows | Total 3 inner panel */}
              <div className="rv3-inner-panel">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink)' }}>
                    Windows <span style={{ color: 'var(--text-3)', fontWeight: 400 }}>| Total 3</span>
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
                  {windowTiles.map(wt => {
                    const active = riskWindow === wt.days;
                    return (
                      <button
                        key={wt.days}
                        type="button"
                        onClick={() => {
                          setRiskWindow(wt.days);
                          setWindowPulse(p => p + 1);
                          haptics.selectionChanged();
                        }}
                        style={{
                          padding: '14px 8px',
                          borderRadius: 16,
                          backgroundColor: active ? 'var(--lime)' : '#F2F9C9',
                          border: 'none',
                          textAlign: 'center',
                          cursor: 'pointer',
                          transition: 'background-color 140ms ease'
                        }}
                      >
                        <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--ink)', letterSpacing: '-0.02em', lineHeight: 1 }}>
                          {wt.days}d
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.section>

            {/* b) 2-col KPI Bento: [Most Recurring / Locked in] | [Next deadline] */}
            <div className="rv3-kpi-grid">
              {/* [col 1, row 1] Most Recurring (LIME) */}
              <motion.div {...cardMotion(4)} className="rv3-kpi-monthly" style={{ padding: '16px 18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 500, color: '#111111', whiteSpace: 'nowrap' }}>Most Recurring</span>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <TrendingUp size={13} color="#111111" />
                  </div>
                </div>
                <div>
                  <div className="rv3-num-tile" style={{ fontSize: monthlyFontSize, maxWidth: '100%' }}>
                    <span className="rv3-curr">{symbol}</span>
                    <span>{monthlyDisplay}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'rgba(17,17,17,0.75)', marginTop: 4 }}>
                    per month
                  </div>
                </div>
              </motion.div>

              {/* [col 2, rows 1-2] Next deadline (BLACK, tall) */}
              <motion.section {...cardMotion(5)} data-tour="radar-kpi-next" className="rv3-kpi-next" style={{ padding: 20 }}>
                <svg
                  width="200"
                  height="200"
                  viewBox="0 0 200 200"
                  style={{ position: 'absolute', right: -40, top: -30, pointerEvents: 'none' }}
                >
                  <circle cx="100" cy="100" r="46" fill="none" stroke="#1A1A1A" strokeWidth="1.5" />
                  <circle cx="100" cy="100" r="74" fill="none" stroke="#1A1A1A" strokeWidth="1.5" />
                  <circle cx="100" cy="100" r="98" fill="none" stroke="#1A1A1A" strokeWidth="1.5" />
                </svg>

                <div style={{ position: 'relative', minWidth: 0, textAlign: 'center' }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.65)', whiteSpace: 'nowrap' }}>
                    Next deadline
                  </div>
                </div>

                <div style={{ position: 'relative', minWidth: 0, textAlign: 'center' }}>
                  <div style={{ fontSize: 'clamp(28px, 3.2vw, 44px)', fontWeight: 800, color: '#FFFFFF', lineHeight: 1, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    {nextCountdown.main}
                  </div>
                  <div style={{ fontSize: 'clamp(13px, 1.1vw, 16px)', fontWeight: 600, color: 'rgba(255,255,255,0.6)', marginTop: 6, whiteSpace: 'nowrap' }}>
                    {nextCountdown.mins}
                  </div>
                  <div style={{ fontSize: 'clamp(12px, 0.95vw, 14px)', fontWeight: 500, color: 'rgba(255,255,255,0.6)', marginTop: 8, whiteSpace: 'nowrap' }}>
                    {nextUpcoming ? `${canViewNumbers ? format(nextUpcoming.annualized_value || 0) : `${symbol}••••`} at stake` : '—'}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, position: 'relative' }}>
                  <button
                    type="button"
                    onClick={() => nextUpcoming && selectContract(nextUpcoming.id)}
                    style={{
                      width: 42,
                      height: 42,
                      aspectRatio: '1',
                      flexShrink: 0,
                      borderRadius: '50%',
                      border: 'none',
                      backgroundColor: 'var(--lime)',
                      color: 'var(--ink)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                    aria-label="Decide on next deadline"
                  >
                    <ArrowRight size={17} strokeWidth={2.2} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (nextUpcoming) selectContract(nextUpcoming.id);
                      setView('reminders');
                    }}
                    style={{
                      width: 42,
                      height: 42,
                      aspectRatio: '1',
                      flexShrink: 0,
                      borderRadius: '50%',
                      border: 'none',
                      backgroundColor: '#FFFFFF',
                      color: 'var(--ink)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                    aria-label="Open reminders"
                  >
                    <Bell size={16} strokeWidth={2} />
                  </button>
                </div>
              </motion.section>

              {/* [col 1, row 2] Locked in (WHITE) */}
              <motion.div {...cardMotion(6)} className="rv3-kpi-white">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-3)', whiteSpace: 'nowrap' }}>Locked in</span>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: 'var(--lime)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Lock size={13} color="var(--ink)" />
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: lockedFontSize, fontWeight: 700, color: 'var(--ink)', lineHeight: 1, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', display: 'inline-flex', alignItems: 'flex-start', maxWidth: '100%' }}>
                    <span className="rv3-curr" style={{ fontWeight: 700 }}>{symbol}</span>
                    <span>{lockedDisplay}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 4 }}>{missedContracts.length} past notice</div>
                </div>
              </motion.div>
            </div>
          </div>

          {/* ROW 2 — DECISION CALENDAR (9 cols, height 260px) */}
          <motion.section {...cardMotion(8)} data-tour="radar-calendar" className="rv3-card rv3-card-calendar" style={{ height: 260, justifyContent: 'space-between' }}>
            <div className="rv3-card-header" style={{ marginBottom: 10 }}>
              <h2 className="rv3-card-title">
                <span className="rv3-lime-sq" />
                <span>Decision calendar</span>
              </h2>

              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', backgroundColor: '#F3F3F0', padding: 3, borderRadius: 999, border: '1px solid #E6E6E3' }}>
                {['All', 'Critical', 'Action', 'Safe', 'Missed'].map(chip => {
                  const active = tierFilter === chip;
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setTierFilter(chip);
                        haptics.impactLight();
                      }}
                      className="rv3-chip"
                      style={{
                        height: 28,
                        padding: '0 12px',
                        backgroundColor: active ? '#C8F031' : 'transparent',
                        color: active ? '#111111' : '#555552',
                        fontWeight: active ? 600 : 500,
                        boxShadow: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Inner var(--inset) chart panel with legend top-right */}
            <div className="rv3-inner-panel rv3-cal-scroll" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '10px 14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 12, fontSize: 11, color: 'var(--text-3)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: 'var(--lime)' }} /> This week
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: 'var(--lime-soft)' }} /> Critical
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: 'var(--ink)' }} /> Due
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: 'var(--line)' }} /> Quiet
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: 112, width: 34, flexShrink: 0 }}>
                  <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{canViewNumbers ? formatCompactK(convert(weeklyBars.maxVal), symbol) : `${symbol}•••`}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{canViewNumbers ? formatCompactK(convert(weeklyBars.maxVal / 2), symbol) : `${symbol}•••`}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{symbol}0</span>
                </div>

                <div style={{ flex: 1, minWidth: 380 }}>
                  <div style={{ position: 'relative', height: 112, borderLeft: '1px solid #D8D8D4', borderBottom: '1px solid #D8D8D4', display: 'flex', alignItems: 'flex-end', gap: 6, paddingLeft: 10, paddingBottom: 0 }}>
                    {/* Subtle Y-axis reference lines */}
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, borderTop: '1px dashed rgba(17, 17, 17, 0.08)', pointerEvents: 'none' }} />
                    <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, borderTop: '1px dashed rgba(17, 17, 17, 0.08)', pointerEvents: 'none' }} />
                    {weeklyBars.bars.map((bar, idx) => {
                      const isEmpty = bar.total <= 0;
                      const heightPx = isEmpty ? 12 : Math.max(14, Math.round((bar.total / weeklyBars.maxVal) * 96));
                      const isActive = bar.weekOffset === activeWeekOffset;
                      const bg = isEmpty
                        ? 'var(--line)'
                        : bar.isCurrent
                        ? 'var(--lime)'
                        : bar.hasCritical && !bar.isPast
                        ? 'var(--lime-soft)'
                        : bar.isPast
                        ? 'rgba(17, 17, 17, 0.25)'
                        : 'var(--ink)';

                      return (
                        <div
                          key={bar.weekOffset}
                          onMouseEnter={() => setHoveredWeek(bar.weekOffset)}
                          onMouseLeave={() => setHoveredWeek(null)}
                          onClick={() => setHoveredWeek(bar.weekOffset)}
                          style={{
                            flex: 1,
                            position: 'relative',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            height: '100%',
                            cursor: 'pointer',
                            scrollSnapAlign: 'start'
                          }}
                        >
                          {isActive && (
                            <>
                              <div
                                style={{
                                  position: 'absolute',
                                  bottom: heightPx + 12,
                                  backgroundColor: '#FFFFFF',
                                  color: 'var(--ink)',
                                  fontSize: 11,
                                  fontWeight: 600,
                                  padding: '4px 8px',
                                  borderRadius: 999,
                                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                                  whiteSpace: 'nowrap',
                                  zIndex: 10
                                }}
                              >
                                {canViewNumbers ? formatCompactK(convert(bar.total), symbol) : `${symbol}•••`}
                              </div>
                              <div
                                style={{
                                  position: 'absolute',
                                  bottom: heightPx - 5,
                                  width: 10,
                                  height: 10,
                                  borderRadius: '50%',
                                  backgroundColor: '#FFFFFF',
                                  border: '2px solid var(--ink)',
                                  zIndex: 9
                                }}
                              />
                            </>
                          )}
                          <motion.div
                            initial={isReduced ? false : { scaleY: 0 }}
                            animate={{ scaleY: 1 }}
                            transition={{ duration: 0.4, delay: 0.05 + idx * 0.012, ease: [0.22, 1, 0.36, 1] }}
                            style={{
                              width: '100%',
                              height: heightPx,
                              borderRadius: '10px 10px 4px 4px',
                              backgroundColor: bg,
                              transformOrigin: 'bottom'
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', gap: 6, marginTop: 4, paddingLeft: 10 }}>
                    {weeklyBars.bars.map(bar => (
                      <div key={bar.weekOffset} style={{ flex: 1, fontSize: 11, color: 'var(--text-3)', whiteSpace: 'nowrap' }}>
                        {bar.monthLabel}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.section>

          {/* ROW 3 — BOTTOM (Donezo style): Owners | Decisions made | Next deadline */}
          <div className="rv3-row-3">
            {/* a) Owners */}
            <motion.section {...cardMotion(9)} data-tour="radar-owners" className="rv3-card rv3-card-owners" style={{ justifyContent: 'flex-start' }}>
              <div className="rv3-card-header" style={{ marginBottom: 16 }}>
                <h2 className="rv3-card-title">
                  <span className="rv3-lime-sq" />
                  <span>Owners</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setView('team')}
                  className="rv3-outline-pill"
                >
                  <Plus size={12} />
                  <span>Add member</span>
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {ownerRows.map(o => {
                  const statusChip = o.critical > 0
                    ? { label: `${o.critical} critical`, bg: '#FDECEF', color: '#E11D48' }
                    : o.action > 0
                    ? { label: 'Action', bg: '#FEF3C7', color: '#B45309' }
                    : { label: 'On track', bg: '#ECFDF5', color: '#047857' };

                  return (
                    <div
                      key={o.name}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '8px 10px',
                        borderRadius: 12,
                        backgroundColor: '#F6F6F4'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <div
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: '50%',
                            backgroundColor: 'var(--inset)',
                            color: 'var(--ink)',
                            fontSize: 13,
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}
                        >
                          {o.name[0].toUpperCase()}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 14,
                              fontWeight: 600,
                              color: 'var(--ink)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              ...(shouldBlurName(o.name) ? { filter: 'blur(5px)', userSelect: 'none' } : {})
                            }}
                          >
                            {o.name}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            Owns {o.count} contracts · {canViewNumbers ? formatCompactK(convert(o.total), symbol) : `${symbol}•••`}
                          </div>
                        </div>
                      </div>

                      <span
                        className="rv3-chip"
                        style={{ height: 22, fontSize: 11, backgroundColor: statusChip.bg, color: statusChip.color, flexShrink: 0 }}
                      >
                        {statusChip.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </motion.section>

            {/* b) Decisions made SVG half-donut gauge */}
            <motion.section {...cardMotion(10)} data-tour="radar-gauge" className="rv3-card rv3-card-gauge" style={{ justifyContent: 'space-between' }}>
              <div className="rv3-card-header">
                <h2 className="rv3-card-title">
                  <span className="rv3-lime-sq" />
                  <span>Decisions made</span>
                </h2>
              </div>

              <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
                <svg width="216" height="126" viewBox="0 0 216 126" style={{ display: 'block', margin: '0 auto', overflow: 'visible' }}>
                  <defs>
                    <pattern id="rv3-hatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                      <line x1="0" y1="0" x2="0" y2="6" stroke="var(--line)" strokeWidth="2.5" />
                    </pattern>
                  </defs>
                  {/* Base track (Pending = hatched grey) */}
                  <path
                    d="M 32 108 A 76 76 0 0 1 184 108"
                    fill="none"
                    stroke="url(#rv3-hatch)"
                    strokeWidth="22"
                    strokeLinecap="round"
                  />
                  {/* Action window segment (ink) */}
                  {actionLen > 0 && (
                    <path
                      d="M 32 108 A 76 76 0 0 1 184 108"
                      fill="none"
                      stroke="var(--ink)"
                      strokeWidth="22"
                      strokeLinecap="round"
                      strokeDasharray={`${decidedLen + actionLen} ${halfCirc}`}
                    />
                  )}
                  {/* Decided segment (lime) */}
                  {decidedLen > 0 && (
                    <path
                      d="M 32 108 A 76 76 0 0 1 184 108"
                      fill="none"
                      stroke="var(--lime)"
                      strokeWidth="22"
                      strokeLinecap="round"
                      strokeDasharray={`${decidedLen} ${halfCirc}`}
                    />
                  )}
                </svg>

                <div style={{ position: 'absolute', bottom: 8, textAlign: 'center' }}>
                  <div className="rv3-num-gauge" style={{ fontSize: 36 }}>{gaugeStats.decidedPct}%</div>
                  <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>Decided</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, fontSize: 12, color: 'var(--text-3)', flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: 'var(--lime)', flexShrink: 0 }} /> Decided
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: 'var(--ink)', flexShrink: 0 }} /> Action
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: 'var(--line)', flexShrink: 0 }} /> Pending
                </span>
              </div>
            </motion.section>
          </div>
        </div>
      </div>

      {/* ROW 4 — CONTRACTS TABLE (12 cols full width, Finexy style) */}
      <motion.section {...cardMotion(12)} data-tour="radar-table" className="rv3-card rv3-card-table">
        <div className="rv3-card-header" style={{ height: 'auto', minHeight: 40, marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h2 className="rv3-card-title">
              <span className="rv3-lime-sq" />
              <span>Contracts</span>
            </h2>
            <span className="rv3-chip" style={{ backgroundColor: 'var(--inset)', color: 'var(--ink)' }}>
              {tableContracts.length}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div
              className="rv3-table-search"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                height: 40,
                width: 260,
                padding: '0 14px',
                borderRadius: 999,
                backgroundColor: '#F4F4F2',
                border: '1px solid #E6E6E3'
              }}
            >
              <Search size={14} color="var(--text-3)" />
              <input
                type="text"
                placeholder="Search contracts…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  fontSize: 13,
                  color: 'var(--ink)',
                  width: '100%'
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                const order = ['All', 'Critical', 'Action', 'Safe', 'Missed'];
                const next = order[(order.indexOf(tierFilter) + 1) % order.length];
                setTierFilter(next);
                haptics.impactLight();
              }}
              className="rv3-outline-pill"
              style={{ height: 40, padding: '0 14px', fontSize: 13 }}
            >
              <SlidersHorizontal size={13} />
              <span>Filter: {tierFilter}</span>
            </button>
          </div>
        </div>

        {/* Finexy Table Container */}
        <div className="rv3-table-shell">
          <div className="rv3-table-head">
            <input
              type="checkbox"
              aria-label="Select all visible contracts"
              checked={tableContracts.slice(0, 5).length > 0 && tableContracts.slice(0, 5).every(c => selectedIds.includes(c.id))}
              onChange={(e) => {
                if (e.target.checked) {
                  setSelectedIds(tableContracts.slice(0, 5).map(c => c.id));
                } else {
                  setSelectedIds([]);
                }
              }}
            />
            <span>Vendor</span>
            <span>Contract</span>
            <span>Notice date</span>
            <span>Days left</span>
            <span>Owner</span>
            <span>Status</span>
            <span style={{ textAlign: 'right' }}>Annual value</span>
            <span />
          </div>

          {tableContracts.slice(0, 5).map(c => {
            const isSelected = selectedIds.includes(c.id);
            const days = c.days_until_notice;
            const isUrgent = days <= 14;
            const daysText = days < 0 ? `${Math.abs(days)}d ago` : `${days}d left`;
            const tier = c.urgency_tier || 'Safe';
            const dotColor = tier === 'Critical'
              ? '#F43F5E'
              : tier === 'Action Window'
              ? '#F59E0B'
              : tier === 'Safe'
              ? '#10B981'
              : '#94A3B8';
            const statusText = tier === 'Action Window' ? 'Action' : tier;

            return (
              <div
                key={c.id}
                className={`rv3-table-row ${isSelected ? 'selected' : ''}`}
                onClick={() => selectContract(c.id)}
              >
                <input
                  type="checkbox"
                  aria-label={`Select ${c.vendor_name}`}
                  checked={isSelected}
                  onClick={(e) => e.stopPropagation()}
                  onChange={() => {
                    setSelectedIds(prev => (prev.includes(c.id) ? prev.filter(x => x !== c.id) : [...prev, c.id]));
                  }}
                />

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      backgroundColor: 'var(--inset)',
                      color: 'var(--ink)',
                      fontSize: 12,
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    {(c.vendor_name || 'V')[0].toUpperCase()}
                  </div>
                  <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {c.vendor_name}
                  </span>
                </div>

                <span style={{ fontSize: 14, color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {c.contract_name || c.category}
                </span>

                <span style={{ fontSize: 13, color: 'var(--text-3)' }}>
                  {formatShortDate(c.drop_dead_date)}
                </span>

                <span style={{ fontSize: 13, fontWeight: 500, color: isUrgent ? '#E11D48' : 'var(--text-3)' }}>
                  {daysText}
                </span>

                <span
                  style={{
                    fontSize: 13,
                    color: 'var(--ink)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    ...(shouldBlurName(c.owner_name) ? { filter: 'blur(5px)', userSelect: 'none' } : {})
                  }}
                >
                  {c.owner_name}
                </span>

                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--ink)' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: dotColor }} />
                  <span>{statusText}</span>
                </span>

                <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)', textAlign: 'right' }}>
                  {canViewNumbers ? format(c.annualized_value || 0) : `${symbol}••••`}
                </span>

                <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    aria-label="Contract actions"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenuId(prev => (prev === c.id ? null : c.id));
                    }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: 'var(--text-3)' }}
                  >
                    <MoreHorizontal size={16} />
                  </button>

                  {openMenuId === c.id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        position: 'absolute',
                        right: 0,
                        bottom: 'calc(100% + 4px)',
                        zIndex: 50,
                        minWidth: 160,
                        backgroundColor: '#FFFFFF',
                        border: '1px solid var(--line)',
                        borderRadius: 12,
                        boxShadow: '0 8px 20px rgba(0,0,0,0.08)',
                        padding: 6,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => { resolveRenew(c.id); setOpenMenuId(null); }}
                        style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: 'none', textAlign: 'left', fontSize: 12.5, fontWeight: 500, cursor: 'pointer' }}
                      >
                        Renew +1 yr
                      </button>
                      <button
                        type="button"
                        onClick={() => { resolveInReview(c.id); setOpenMenuId(null); }}
                        style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: 'none', textAlign: 'left', fontSize: 12.5, fontWeight: 500, cursor: 'pointer' }}
                      >
                        Mark In Review
                      </button>
                      <button
                        type="button"
                        onClick={() => { setOpenMenuId(null); selectContract(c.id); }}
                        style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: 'none', textAlign: 'left', fontSize: 12.5, fontWeight: 500, cursor: 'pointer' }}
                      >
                        Open Details
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile Stacked Cards */}
        <div className="rv3-mobile-table">
          {tableContracts.slice(0, 5).map(c => (
            <div
              key={c.id}
              onClick={() => selectContract(c.id)}
              style={{
                padding: '12px 14px',
                borderRadius: 14,
                backgroundColor: 'var(--inset)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>{c.vendor_name}</div>
                <div className="rv3-muted">{formatShortDate(c.drop_dead_date)}</div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>
                  {canViewNumbers ? format(c.annualized_value || 0) : `${symbol}••••`}
                </div>
                <div style={{ fontSize: 12, color: c.days_until_notice <= 14 ? '#E11D48' : 'var(--text-3)' }}>
                  {c.days_until_notice < 0 ? `${Math.abs(c.days_until_notice)}d ago` : `${c.days_until_notice}d left`}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 }}>
          <span className="rv3-muted">
            Showing {Math.min(5, tableContracts.length)} of {tableContracts.length}
          </span>
          <button
            type="button"
            onClick={() => setView('contracts')}
            className="rv3-outline-pill"
            style={{ height: 32, padding: '0 14px', fontSize: 12.5 }}
          >
            View all →
          </button>
        </div>
      </motion.section>
    </div>
  );
}
