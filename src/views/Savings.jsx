import { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Plus,
  Search,
  SlidersHorizontal,
  X
} from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useAuth } from '../store/authContext.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { storage } from '../store/storageAdapter.js';
import { parseUTCDate } from '../engine/dateUtils.js';
import { MetricNumber } from '../components/MetricNumber.jsx';
import { LogSavingsModal, SavingsGoalsModal } from '../components/SavingsModals.jsx';
import { Tooltip } from '../components/ui/Tooltip.jsx';
import { prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';
import '../styles/savingsBento.css';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const DEFAULT_SAVINGS_GOALS = {
  annualTarget: 140000,
  subGoals: [
    { id: 'goal_saas', title: 'SaaS', category: 'SaaS', target: 70000, color: '#84CC16' },
    { id: 'goal_retainer', title: 'Retainers', category: 'Vendor Retainer', target: 35000, color: '#111111' },
    { id: 'goal_infra', title: 'Infra & Lease', category: 'InfraMix', target: 35000, color: '#0284C7' }
  ]
};

function formatShortDate(dateStr) {
  const d = parseUTCDate(dateStr);
  if (!d) return dateStr || '—';
  return `${d.getUTCDate()} ${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function Savings() {
  const {
    allDecisionLog = [],
    enrichedContracts = [],
    selectContract,
    resolveCancel,
    resolveRenegotiate,
    today
  } = useRadar();

  const { format, symbol, convert } = useCurrency();
  const { isAdmin, canViewNumbers, isNumbersLockedByAdmin, accessPolicy, setHideNumbersGlobal } = useAuth();
  const isReduced = prefersReducedMotion();

  const [timeframe, setTimeframe] = useState('all'); // 'all' | '6m' | '90d'
  const [localHideAmounts, setLocalHideAmounts] = useState(false);
  const hideAmounts = !canViewNumbers || localHideAmounts;
  const [flowMode, setFlowMode] = useState('all'); // 'all' | 'cancel' | 'renegotiate'
  const [activeMonthKey, setActiveMonthKey] = useState(null);
  const [selectedGoalId, setSelectedGoalId] = useState('annual');
  const [pickSlide, setPickSlide] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState('all'); // 'all' | 'SaaS' | 'Vendor Retainer' | 'InfraMix'
  const [decisionFilter, setDecisionFilter] = useState('all'); // 'all' | 'cancel' | 'renegotiate' | 'renew'
  const [ledgerSearch, setLedgerSearch] = useState('');

  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [preselectedPick, setPreselectedPick] = useState(null);
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);

  const [savingsGoals, setSavingsGoals] = useState(() => {
    const stored = storage.getSavingsGoals(null);
    if (stored && typeof stored.annualTarget === 'number' && Array.isArray(stored.subGoals)) {
      return stored;
    }
    return DEFAULT_SAVINGS_GOALS;
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const handleSaveGoals = (nextGoals) => {
    setSavingsGoals(nextGoals);
    storage.setSavingsGoals(nextGoals);
    if (selectedGoalId !== 'annual' && !nextGoals.subGoals.some(g => g.id === selectedGoalId)) {
      setSelectedGoalId('annual');
    }
  };

  const contractMap = useMemo(() => {
    const map = {};
    enrichedContracts.forEach(c => {
      map[c.id] = c;
    });
    return map;
  }, [enrichedContracts]);

  const { cutoffTimeMs, todayMs } = useMemo(() => {
    const parsedToday = parseUTCDate(today);
    const anchorMs = parsedToday ? parsedToday.getTime() : 0;
    if (timeframe === 'all' || anchorMs === 0) {
      return { cutoffTimeMs: 0, todayMs: anchorMs };
    }
    const daysBack = timeframe === '90d' ? 90 : 183;
    return {
      cutoffTimeMs: anchorMs - daysBack * 86400000,
      todayMs: anchorMs
    };
  }, [timeframe, today]);

  const {
    chronologicalRows,
    totalSavedUSD,
    cancelledSavedUSD,
    renegotiatedSavedUSD,
    cancellationsCount,
    renegotiationsCount,
    interventionsCount,
    categoryTotalsMap
  } = useMemo(() => {
    const sortedAsc = [...allDecisionLog].sort((a, b) => {
      const da = a.decision_date || a.timestamp || '';
      const db = b.decision_date || b.timestamp || '';
      return da > db ? 1 : da < db ? -1 : 0;
    });

    let runningAll = 0;
    let totalInWindow = 0;
    let cancelSum = 0;
    let renegoSum = 0;
    let cancels = 0;
    let renegos = 0;
    const catMap = {
      SaaS: { category: 'SaaS', saved: 0, count: 0 },
      'Vendor Retainer': { category: 'Vendor Retainer', saved: 0, count: 0 },
      Lease: { category: 'Lease', saved: 0, count: 0 },
      Telecom: { category: 'Telecom', saved: 0, count: 0 },
      Insurance: { category: 'Insurance', saved: 0, count: 0 },
      Other: { category: 'Other', saved: 0, count: 0 }
    };

    const enriched = [];

    sortedAsc.forEach(entry => {
      const saved = Math.max(0, Number(entry.cost_saved) || 0);
      if (saved > 0) runningAll += saved;

      const dateStr = entry.decision_date || entry.timestamp || '';
      const parsed = parseUTCDate(dateStr);
      const entryMs = parsed ? parsed.getTime() : todayMs;
      const inWindow = cutoffTimeMs === 0 || entryMs >= cutoffTimeMs;

      const contract = contractMap[entry.contract_id];
      const vendor = entry.vendor_name || contract?.vendor_name || 'Vendor';
      const category = contract?.category || 'SaaS';
      const act = (entry.action_taken || entry.decision_type || '').toLowerCase();

      if (inWindow) {
        if (saved > 0) {
          totalInWindow += saved;
          const bucket = catMap[category] || catMap.Other;
          bucket.saved += saved;
          bucket.count += 1;
        }
        if (act.includes('cancel')) {
          cancels += 1;
          cancelSum += saved;
        } else if (act.includes('renegotiat')) {
          renegos += 1;
          renegoSum += saved;
        }
      }

      enriched.push({
        ...entry,
        vendor,
        category,
        savedUSD: saved,
        cumulativeUSD: runningAll,
        dateStr,
        inWindow
      });
    });

    return {
      chronologicalRows: enriched.filter(r => r.inWindow).reverse(),
      totalSavedUSD: totalInWindow,
      cancelledSavedUSD: cancelSum,
      renegotiatedSavedUSD: renegoSum,
      cancellationsCount: cancels,
      renegotiationsCount: renegos,
      interventionsCount: cancels + renegos,
      categoryTotalsMap: catMap
    };
  }, [allDecisionLog, contractMap, cutoffTimeMs, todayMs]);

  const capturePct = useMemo(() => {
    const activeAnnual = enrichedContracts
      .filter(c => c.status === 'Active' || c.status === 'In Review')
      .reduce((s, c) => s + (c.annualized_value || 0), 0);
    if (activeAnnual <= 0) return '12.0';
    return ((totalSavedUSD / (activeAnnual + totalSavedUSD)) * 100).toFixed(1);
  }, [enrichedContracts, totalSavedUSD]);

  // 6-Month Capsule Pill Chart Data
  const monthlyCapsules = useMemo(() => {
    const anchor = parseUTCDate(today) || new Date();
    const anchorYear = anchor.getUTCFullYear();
    const anchorMonth = anchor.getUTCMonth();

    const buckets = [];
    const bucketByKey = {};

    for (let offset = -5; offset <= 0; offset++) {
      const d = new Date(Date.UTC(anchorYear, anchorMonth + offset, 1));
      const y = d.getUTCFullYear();
      const m = d.getUTCMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      const item = {
        key,
        shortLabel: SHORT_MONTHS[m],
        fullLabel: `${SHORT_MONTHS[m]} ${y}`,
        cancelled: 0,
        renegotiated: 0,
        total: 0
      };
      buckets.push(item);
      bucketByKey[key] = item;
    }

    allDecisionLog.forEach(entry => {
      const saved = Math.max(0, Number(entry.cost_saved) || 0);
      if (saved <= 0) return;
      const d = parseUTCDate(entry.decision_date || entry.timestamp);
      if (!d) return;
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      const target = bucketByKey[key];
      if (!target) return;

      const act = (entry.action_taken || entry.decision_type || '').toLowerCase();
      if (act.includes('cancel')) target.cancelled += saved;
      else target.renegotiated += saved;
      target.total += saved;
    });

    const values = buckets.map(b =>
      flowMode === 'cancel' ? b.cancelled : flowMode === 'renegotiate' ? b.renegotiated : b.total
    );
    const maxVal = Math.max(...values, 15000);
    return { buckets, maxVal };
  }, [allDecisionLog, today, flowMode]);

  const selectedMonthBucket = useMemo(() => {
    if (activeMonthKey) {
      const match = monthlyCapsules.buckets.find(b => b.key === activeMonthKey);
      if (match) return match;
    }
    let best = monthlyCapsules.buckets[monthlyCapsules.buckets.length - 1];
    monthlyCapsules.buckets.forEach(b => {
      if (b.total > (best?.total || 0)) best = b;
    });
    return best;
  }, [activeMonthKey, monthlyCapsules.buckets]);

  // Goals Evaluation
  const evaluatedGoals = useMemo(() => {
    const computeForCategory = (catKey) => {
      if (!catKey || catKey === 'All') return totalSavedUSD;
      if (catKey === 'InfraMix') {
        return (
          (categoryTotalsMap.Lease?.saved || 0) +
          (categoryTotalsMap.Telecom?.saved || 0) +
          (categoryTotalsMap.Insurance?.saved || 0) +
          (categoryTotalsMap.Other?.saved || 0)
        );
      }
      return categoryTotalsMap[catKey]?.saved || 0;
    };

    const subList = (savingsGoals.subGoals || []).map(g => {
      const achieved = computeForCategory(g.category);
      const target = Math.max(1000, Number(g.target) || 10000);
      const pct = Math.min(100, Math.round((achieved / target) * 100));
      const rawPct = Math.round((achieved / target) * 100);
      return { ...g, achieved, target, pct, rawPct };
    });

    const annualTarget = Math.max(5000, Number(savingsGoals.annualTarget) || 140000);
    const annualPct = Math.min(100, Math.round((totalSavedUSD / annualTarget) * 100));
    const annualRawPct = Math.round((totalSavedUSD / annualTarget) * 100);

    return {
      annual: {
        id: 'annual',
        title: 'Annual target',
        achieved: totalSavedUSD,
        target: annualTarget,
        pct: annualPct,
        rawPct: annualRawPct
      },
      subList
    };
  }, [savingsGoals, totalSavedUSD, categoryTotalsMap]);

  const activeGaugeGoal = useMemo(() => {
    if (selectedGoalId === 'annual') return evaluatedGoals.annual;
    return evaluatedGoals.subList.find(g => g.id === selectedGoalId) || evaluatedGoals.annual;
  }, [selectedGoalId, evaluatedGoals]);

  // Semi-Circle Arc Geometry (SVG 220x120, center 110, 102, R=78)
  const gaugeArc = useMemo(() => {
    const R = 78;
    const cx0 = 110;
    const cy0 = 102;
    const arcLen = Math.PI * R;
    const progress = Math.min(1, Math.max(0.02, activeGaugeGoal.achieved / Math.max(1, activeGaugeGoal.target)));
    const dash = progress * arcLen;
    const angle = Math.PI * (1 - progress);
    return {
      arcLen,
      dash,
      knobX: cx0 + R * Math.cos(angle),
      knobY: cy0 - R * Math.sin(angle)
    };
  }, [activeGaugeGoal]);

  // Top 3 Clean Category Groups
  const categoryCards = useMemo(() => {
    const saas = categoryTotalsMap.SaaS?.saved || 0;
    const retainers = categoryTotalsMap['Vendor Retainer']?.saved || 0;
    const infra =
      (categoryTotalsMap.Lease?.saved || 0) +
      (categoryTotalsMap.Telecom?.saved || 0) +
      (categoryTotalsMap.Insurance?.saved || 0) +
      (categoryTotalsMap.Other?.saved || 0);

    const denom = Math.max(1, totalSavedUSD);
    return [
      { key: 'SaaS', label: 'SaaS', saved: saas, pct: Math.round((saas / denom) * 100), variant: 'is-primary' },
      { key: 'Vendor Retainer', label: 'Retainers', saved: retainers, pct: Math.round((retainers / denom) * 100), variant: 'is-secondary' },
      { key: 'InfraMix', label: 'Infra & Lease', saved: infra, pct: Math.round((infra / denom) * 100), variant: 'is-neutral' }
    ];
  }, [categoryTotalsMap, totalSavedUSD]);

  // Next Opportunities (2 clean cards per slide)
  const opportunities = useMemo(() => {
    return enrichedContracts
      .filter(c => (c.status === 'Active' || c.status === 'In Review') && (c.days_until_notice ?? -1) >= 0)
      .sort((a, b) => (a.days_until_notice ?? 999) - (b.days_until_notice ?? 999))
      .slice(0, 6)
      .map(c => {
        const annual = c.annualized_value || 0;
        const estPct = c.category === 'Vendor Retainer' ? 25 : 18;
        return {
          contract: c,
          estSaveUSD: Math.round(annual * (estPct / 100)),
          estPct,
          strategy: c.category === 'Vendor Retainer' ? 'Scope & retainer cap' : 'Seat & tier right-size'
        };
      });
  }, [enrichedContracts]);

  const totalSlides = Math.max(1, Math.ceil(opportunities.length / 2));
  const slideItems = opportunities.slice(pickSlide * 2, pickSlide * 2 + 2);

  // Proportional Bar %
  const cancelBarPct = useMemo(() => {
    if (totalSavedUSD <= 0) return 50;
    return Math.round((cancelledSavedUSD / totalSavedUSD) * 100);
  }, [cancelledSavedUSD, totalSavedUSD]);

  // Filtered History Rows
  const filteredLedger = useMemo(() => {
    let list = chronologicalRows.filter(d => !(d.action_taken || '').toLowerCase().includes('creat'));

    if (categoryFilter !== 'all') {
      if (categoryFilter === 'InfraMix') {
        list = list.filter(d => !['SaaS', 'Vendor Retainer'].includes(d.category));
      } else {
        list = list.filter(d => d.category === categoryFilter);
      }
    }

    if (decisionFilter !== 'all') {
      list = list.filter(d => {
        const act = (d.action_taken || d.decision_type || '').toLowerCase();
        if (decisionFilter === 'cancel') return act.includes('cancel');
        if (decisionFilter === 'renegotiate') return act.includes('renegotiat');
        if (decisionFilter === 'renew') return act.includes('renew');
        return true;
      });
    }

    if (ledgerSearch.trim()) {
      const q = ledgerSearch.toLowerCase().trim();
      list = list.filter(d => d.vendor.toLowerCase().includes(q) || d.category.toLowerCase().includes(q));
    }

    return list;
  }, [chronologicalRows, categoryFilter, decisionFilter, ledgerSearch]);

  const maskOrFormat = (usdVal, opts = {}) => {
    if (hideAmounts) return `${symbol}••••`;
    return format(usdVal, opts);
  };

  const handleExportCSV = () => {
    const headers = ['Date', 'Vendor', 'Category', 'Action', 'Annual Saved (USD)'];
    const rows = filteredLedger.map(item => [
      item.dateStr || '',
      `"${(item.vendor || '').replace(/"/g, '""')}"`,
      `"${(item.category || '').replace(/"/g, '""')}"`,
      item.action_taken || item.decision_type || 'Resolved',
      Math.round(item.savedUSD || 0)
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vesper_savings_${today}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    haptics.impactMedium();
  };

  const openLogModal = (pick = null) => {
    setPreselectedPick(pick);
    setIsLogModalOpen(true);
    haptics.impactLight();
  };

  const cardAnim = (idx) =>
    isReduced
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.25, delay: idx * 0.035, ease: [0.22, 1, 0.36, 1] }
        };

  const timeframeLabel = timeframe === 'all' ? 'All time' : timeframe === '6m' ? 'Last 6 months' : 'Last 90 days';
  const totalSavedStr = Math.round(convert(totalSavedUSD)).toLocaleString();
  const totalSavedLen = symbol.trim().length + totalSavedStr.length;
  const savHeroFontSize = totalSavedLen >= 12 ? 'clamp(24px, 2.3vw, 32px)' : totalSavedLen >= 10 ? 'clamp(30px, 2.8vw, 40px)' : 'clamp(38px, 3.8vw, 52px)';
  const savSplitFontSize = totalSavedLen >= 11 ? 18 : 26;

  return (
    <div className="sav-root">
      {/* Slim 40px Toolbar (matches Radar.jsx) */}
      <div className="sav-toolbar">
        <div className="sav-toolbar-meta">
          {timeframeLabel} · {interventionsCount} interventions
        </div>

        <div className="sav-toolbar-actions">
          <div className="sav-seg" role="group" aria-label="Timeframe">
            {[
              { id: 'all', label: 'All' },
              { id: '6m', label: '6M' },
              { id: '90d', label: '90d' }
            ].map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTimeframe(opt.id);
                  haptics.impactLight();
                }}
                className={`sav-seg-btn ${timeframe === opt.id ? 'active' : ''}`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsGoalsModalOpen(true);
              haptics.impactLight();
            }}
            className="sav-pill-btn is-outline"
            style={{ height: 34 }}
          >
            Goals
          </button>

          <button
            type="button"
            onClick={() => openLogModal(null)}
            className="sav-pill-btn is-dark"
            style={{ height: 34 }}
          >
            <Plus size={14} strokeWidth={2.3} />
            <span>Log saving</span>
          </button>
        </div>
      </div>

      {/* ROW 1 — TOTAL SAVED HERO + RESOLUTION SPLIT */}
      <div className="sav-row-hero">
        {/* Left: Minimal Pure-White Hero Balance Card (Image 2 style) */}
        <motion.section {...cardAnim(0)} data-tour="savings-hero" className="sav-card" style={{ justifyContent: 'space-between', gap: 22 }}>
          <div className="sav-card-head" style={{ marginBottom: 0 }}>
            <h2 className="sav-card-title">
              <span className="sav-lime-sq" />
              <span>Total saved</span>
            </h2>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Tooltip content="Saved capital ÷ (Active spend + Saved)">
                <span
                  style={{
                    height: 26,
                    padding: '0 10px',
                    borderRadius: 999,
                    backgroundColor: '#ECFCCB',
                    color: '#365314',
                    fontSize: 12,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    cursor: 'default'
                  }}
                >
                  +{capturePct}% capture
                </span>
              </Tooltip>

              {isAdmin && (
                <Tooltip content={accessPolicy.hideNumbersGlobal ? 'Hidden from non-admins (click to reveal)' : 'Hide numbers from non-admins'}>
                  <button
                    type="button"
                    onClick={() => {
                      setHideNumbersGlobal(!accessPolicy.hideNumbersGlobal);
                      haptics.impactLight();
                    }}
                    className="sav-circle-btn"
                    style={
                      accessPolicy.hideNumbersGlobal
                        ? { backgroundColor: '#111111', color: '#C8F031', borderColor: '#111111' }
                        : undefined
                    }
                    aria-label={accessPolicy.hideNumbersGlobal ? 'Reveal numbers to non-admins' : 'Hide numbers from non-admins'}
                  >
                    {hideAmounts ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </Tooltip>
              )}
              {!isAdmin && !isNumbersLockedByAdmin && (
                <Tooltip content={hideAmounts ? 'Show amounts' : 'Mask amounts'}>
                  <button
                    type="button"
                    onClick={() => {
                      setLocalHideAmounts(prev => !prev);
                      haptics.impactLight();
                    }}
                    className="sav-circle-btn"
                    aria-label={hideAmounts ? 'Show amounts' : 'Hide amounts'}
                  >
                    {hideAmounts ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </Tooltip>
              )}
            </div>
          </div>

          <div>
            <div className="sav-hero-num" style={{ fontSize: savHeroFontSize, maxWidth: '100%' }}>
              {hideAmounts ? (
                <span>{symbol}••••••</span>
              ) : (
                <>
                  <span className="sav-hero-curr">{symbol}</span>
                  <MetricNumber
                    value={Math.round(convert(totalSavedUSD))}
                    formatter={(v) => Math.round(v).toLocaleString()}
                  />
                </>
              )}
            </div>
            <div style={{ fontSize: 13, color: '#8A8A8A', marginTop: 8 }}>
              {interventionsCount} resolutions · {maskOrFormat(totalSavedUSD * 3, { compact: true })} 3-yr impact
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => openLogModal(null)}
              className="sav-pill-btn is-lime"
            >
              <Plus size={15} strokeWidth={2.4} />
              <span>Log saving</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsGoalsModalOpen(true);
                haptics.impactLight();
              }}
              className="sav-pill-btn is-dark"
            >
              <span>Set goals</span>
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="sav-pill-btn is-soft"
            >
              <Download size={14} />
              <span>Export</span>
            </button>
          </div>
        </motion.section>

        {/* Right: Clean Breakdown Card */}
        <motion.section {...cardAnim(1)} data-tour="savings-breakdown" className="sav-card" style={{ justifyContent: 'space-between', gap: 18 }}>
          <div className="sav-card-head" style={{ marginBottom: 0 }}>
            <h2 className="sav-card-title">
              <span className="sav-lime-sq" />
              <span>Breakdown</span>
            </h2>
            <span style={{ fontSize: 12, color: '#8A8A8A' }}>Annualized</span>
          </div>

          <div className="sav-split-grid">
            <div className="sav-split-tile">
              <span style={{ fontSize: 12, color: '#8A8A8A', fontWeight: 500 }}>Cancelled</span>
              <div style={{ fontSize: savSplitFontSize, fontWeight: 800, letterSpacing: '-0.025em', color: '#111111', lineHeight: 1 }}>
                {maskOrFormat(cancelledSavedUSD)}
              </div>
              <span style={{ fontSize: 12, color: '#6E6E6A', fontWeight: 500 }}>
                {cancellationsCount} exits
              </span>
            </div>

            <div className="sav-split-tile">
              <span style={{ fontSize: 12, color: '#8A8A8A', fontWeight: 500 }}>Renegotiated</span>
              <div style={{ fontSize: savSplitFontSize, fontWeight: 800, letterSpacing: '-0.025em', color: '#111111', lineHeight: 1 }}>
                {maskOrFormat(renegotiatedSavedUSD)}
              </div>
              <span style={{ fontSize: 12, color: '#6E6E6A', fontWeight: 500 }}>
                {renegotiationsCount} rate cuts
              </span>
            </div>
          </div>

          <div>
            <div className="sav-prop-bar">
              <div
                style={{
                  width: `${Math.max(8, cancelBarPct)}%`,
                  height: '100%',
                  backgroundColor: '#111111',
                  borderRadius: 999,
                  transition: 'width 400ms ease'
                }}
              />
              <div
                style={{
                  width: `${Math.max(8, 100 - cancelBarPct)}%`,
                  height: '100%',
                  backgroundColor: '#C8F031',
                  borderRadius: 999,
                  transition: 'width 400ms ease'
                }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, fontSize: 12, color: '#6E6E6A' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#111111' }} />
                <span>Exits ({cancelBarPct}%)</span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#C8F031' }} />
                <span>Rate cuts ({100 - cancelBarPct}%)</span>
              </span>
            </div>
          </div>
        </motion.section>
      </div>

      {/* ROW 2 — SAVINGS GOAL GAUGE (4) + SAVINGS FLOW CAPSULES (8) */}
      <div className="sav-row-mid">
        {/* Left: Dark Arc Goal + 3 Minimal Sub-Track Bars */}
        <motion.section {...cardAnim(2)} data-tour="savings-goal" className="sav-card" style={{ justifyContent: 'space-between' }}>
          <div>
            <div className="sav-card-head">
              <h2 className="sav-card-title">
                <span className="sav-lime-sq" />
                <span>Savings goal</span>
              </h2>
              <Tooltip content="Edit annual & category targets">
                <button
                  type="button"
                  onClick={() => {
                    setIsGoalsModalOpen(true);
                    haptics.impactLight();
                  }}
                  className="sav-circle-btn"
                  aria-label="Edit savings goals"
                >
                  <SlidersHorizontal size={13} />
                </button>
              </Tooltip>
            </div>

            <div className="sav-goal-dark">
              <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>
                  {activeGaugeGoal.title}
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#C8F031' }}>
                  {activeGaugeGoal.rawPct}%
                </span>
              </div>

              <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <svg width="220" height="120" viewBox="0 0 220 120" style={{ overflow: 'visible' }}>
                  <path
                    d="M 32 102 A 78 78 0 0 1 188 102"
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="14"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 32 102 A 78 78 0 0 1 188 102"
                    fill="none"
                    stroke="#C8F031"
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={`${gaugeArc.dash} ${gaugeArc.arcLen + 30}`}
                    style={{ transition: 'stroke-dasharray 420ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  />
                  <g
                    transform={`translate(${gaugeArc.knobX.toFixed(1)}, ${gaugeArc.knobY.toFixed(1)})`}
                    style={{ transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  >
                    <circle r="8" fill="#FFFFFF" />
                    <circle r="3.8" fill="#111111" />
                  </g>
                </svg>

                <div style={{ position: 'absolute', bottom: 4, textAlign: 'center' }}>
                  <div style={{ fontSize: 26, fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.03em', lineHeight: 1 }}>
                    {maskOrFormat(activeGaugeGoal.achieved)}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.55)', marginTop: 4 }}>
                    of {maskOrFormat(activeGaugeGoal.target, { compact: true })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="sav-goal-tracks">
            {evaluatedGoals.subList.map(goal => {
              const isSelected = selectedGoalId === goal.id;
              return (
                <div
                  key={goal.id}
                  onClick={() => {
                    setSelectedGoalId(prev => (prev === goal.id ? 'annual' : goal.id));
                    haptics.selectionChanged();
                  }}
                  className={`sav-goal-track-row ${isSelected ? 'active' : ''}`}
                >
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#111111' }}>
                    {goal.title}
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#6E6E6A' }}>
                      {goal.rawPct}%
                    </span>
                    <div style={{ width: 54, height: 5, borderRadius: 999, backgroundColor: '#E2E2DD', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${goal.pct}%`,
                          height: '100%',
                          borderRadius: 999,
                          backgroundColor: goal.pct >= 75 ? '#16A34A' : '#84CC16',
                          transition: 'width 350ms ease'
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Right: Clean Capsule Pill Bar Chart (Image 1 Money Flow) */}
        <motion.section {...cardAnim(3)} data-tour="savings-flow" className="sav-card" style={{ justifyContent: 'space-between' }}>
          <div className="sav-card-head" style={{ height: 'auto', flexWrap: 'wrap', marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2 className="sav-card-title">
                <span className="sav-lime-sq" />
                <span>Savings flow</span>
              </h2>
              {selectedMonthBucket && (
                <span style={{ fontSize: 12.5, color: '#8A8A8A' }}>
                  {selectedMonthBucket.fullLabel} ·{' '}
                  <strong style={{ color: '#111111', fontWeight: 700 }}>
                    {maskOrFormat(
                      flowMode === 'cancel'
                        ? selectedMonthBucket.cancelled
                        : flowMode === 'renegotiate'
                        ? selectedMonthBucket.renegotiated
                        : selectedMonthBucket.total
                    )}
                  </strong>
                </span>
              )}
            </div>

            <div className="sav-seg" role="group" aria-label="Savings flow mode">
              {[
                { id: 'all', label: 'All' },
                { id: 'cancel', label: 'Exits' },
                { id: 'renegotiate', label: 'Rate cuts' }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFlowMode(tab.id);
                    haptics.impactLight();
                  }}
                  className={`sav-seg-btn ${flowMode === tab.id ? 'active' : ''}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="sav-capsules-stage">
            {monthlyCapsules.buckets.map(bucket => {
              const displayVal =
                flowMode === 'cancel'
                  ? bucket.cancelled
                  : flowMode === 'renegotiate'
                  ? bucket.renegotiated
                  : bucket.total;

              const isSelected = selectedMonthBucket?.key === bucket.key;
              const ratio = displayVal <= 0 ? 0.12 : Math.max(0.24, (displayVal / monthlyCapsules.maxVal) * 0.9);
              const heightPct = Math.min(92, Math.round(ratio * 100));

              return (
                <Tooltip
                  key={bucket.key}
                  content={
                    displayVal > 0
                      ? `${bucket.fullLabel}: Exits ${maskOrFormat(bucket.cancelled, { compact: true })} · Cuts ${maskOrFormat(bucket.renegotiated, { compact: true })}`
                      : `${bucket.fullLabel}: No savings recorded`
                  }
                >
                  <div
                    className={`sav-capsule-col ${isSelected ? 'active' : ''}`}
                    onMouseEnter={() => setActiveMonthKey(bucket.key)}
                    onClick={() => {
                      setActiveMonthKey(bucket.key);
                      haptics.selectionChanged();
                    }}
                  >
                    <div className="sav-capsule-track">
                      <div
                        className="sav-capsule-fill"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor:
                            displayVal <= 0
                              ? '#E3E3DE'
                              : isSelected
                              ? '#C8F031'
                              : '#DDF67C'
                        }}
                      >
                        {isSelected && displayVal > 0 && (
                          <span className="sav-capsule-pill">
                            {hideAmounts ? '•••' : format(displayVal, { compact: true })}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="sav-capsule-label">{bucket.shortLabel}</span>
                  </div>
                </Tooltip>
              );
            })}
          </div>
        </motion.section>
      </div>

      {/* ROW 3 — BY CATEGORY (3 minimal tiles) + NEXT OPPORTUNITIES (2 clean tiles) */}
      <div className="sav-row-insights">
        <motion.section {...cardAnim(4)} data-tour="savings-category" className="sav-card">
          <div className="sav-card-head">
            <h2 className="sav-card-title">
              <span className="sav-lime-sq" />
              <span>By category</span>
            </h2>

            {categoryFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className="sav-pill-btn is-dark"
                style={{ height: 28, padding: '0 10px', fontSize: 11.5 }}
              >
                <span>Clear</span>
                <X size={12} />
              </button>
            ) : (
              <span style={{ fontSize: 12, color: '#8A8A8A' }}>Click to filter</span>
            )}
          </div>

          <div className="sav-cat-grid">
            {categoryCards.map(cat => (
              <div
                key={cat.key}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setCategoryFilter(prev => (prev === cat.key ? 'all' : cat.key));
                  haptics.selectionChanged();
                }}
                onKeyDown={(e) => e.key === 'Enter' && setCategoryFilter(prev => (prev === cat.key ? 'all' : cat.key))}
                className={`sav-cat-tile ${cat.variant} ${categoryFilter === cat.key ? 'selected' : ''}`}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{cat.label}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, opacity: 0.72 }}>{cat.pct}%</span>
                </div>

                <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1 }}>
                  {maskOrFormat(cat.saved, { compact: true })}
                </div>
              </div>
            ))}
          </div>
        </motion.section>

        <motion.section {...cardAnim(5)} data-tour="savings-opps" className="sav-card">
          <div className="sav-card-head">
            <h2 className="sav-card-title">
              <span className="sav-lime-sq" />
              <span>Next opportunities</span>
            </h2>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                onClick={() => {
                  setPickSlide(s => (s - 1 + totalSlides) % totalSlides);
                  haptics.impactLight();
                }}
                className="sav-circle-btn"
                style={{ width: 28, height: 28 }}
                aria-label="Previous opportunities"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPickSlide(s => (s + 1) % totalSlides);
                  haptics.impactLight();
                }}
                className="sav-circle-btn"
                style={{ width: 28, height: 28 }}
                aria-label="Next opportunities"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {slideItems.length === 0 ? (
            <div style={{ padding: '24px 0', textAlign: 'center', fontSize: 13, color: '#8A8A8A' }}>
              No pending opportunities
            </div>
          ) : (
            <div className="sav-opps-grid">
              {slideItems.map((pick, idx) => (
                <button
                  key={pick.contract.id}
                  type="button"
                  onClick={() => openLogModal(pick)}
                  className={`sav-opp-tile ${idx === 0 ? 'is-lime' : 'is-soft'}`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1 }}>
                      +{hideAmounts ? '•••' : format(pick.estSaveUSD, { compact: true })}
                    </span>
                    <ArrowUpRight size={15} opacity={0.65} />
                  </div>

                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: '#111111' }}>
                      {pick.contract.vendor_name.split(' ').slice(0, 2).join(' ')}
                    </div>
                    <div style={{ fontSize: 12, color: idx === 0 ? 'rgba(17,17,17,0.68)' : '#8A8A8A', marginTop: 2 }}>
                      {pick.contract.days_until_notice}d left
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </motion.section>
      </div>

      {/* ROW 4 — MINIMAL HISTORY TABLE */}
      <motion.section {...cardAnim(6)} data-tour="savings-history" className="sav-card">
        <div className="sav-card-head" style={{ height: 'auto', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h2 className="sav-card-title">
              <span className="sav-lime-sq" />
              <span>History</span>
            </h2>
            <span
              style={{
                height: 22,
                padding: '0 8px',
                borderRadius: 999,
                backgroundColor: '#F4F4F2',
                fontSize: 12,
                fontWeight: 600,
                color: '#111111',
                display: 'inline-flex',
                alignItems: 'center'
              }}
            >
              {filteredLedger.length}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                height: 36,
                width: 220,
                padding: '0 12px',
                borderRadius: 999,
                backgroundColor: '#F4F4F2'
              }}
            >
              <Search size={14} color="#8A8A8A" />
              <input
                id="savings-history-search"
                name="savings-history-search"
                type="text"
                placeholder="Search vendor…"
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                style={{ width: '100%', fontSize: 13, color: '#111111' }}
              />
            </div>

            <div className="sav-seg" role="group" aria-label="Filter history">
              {[
                { id: 'all', label: 'All' },
                { id: 'cancel', label: 'Cancelled' },
                { id: 'renegotiate', label: 'Renegotiated' },
                { id: 'renew', label: 'Renewed' }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setDecisionFilter(tab.id);
                    haptics.impactLight();
                  }}
                  className={`sav-seg-btn ${decisionFilter === tab.id ? 'active' : ''}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredLedger.length === 0 ? (
          <div style={{ padding: '28px 16px', textAlign: 'center', fontSize: 13, color: '#8A8A8A' }}>
            No records match the current filter.
          </div>
        ) : (
          <>
            <div className="sav-table-shell">
              <div className="sav-table-head">
                <span>Vendor</span>
                <span>Category</span>
                <span>Date</span>
                <span>Status</span>
                <span style={{ textAlign: 'right' }}>Saved</span>
                <span />
              </div>

              {filteredLedger.map(item => {
                const act = (item.action_taken || item.decision_type || 'Resolved').toLowerCase();
                const dotColor = act.includes('cancel')
                  ? '#16A34A'
                  : act.includes('renegotiat')
                  ? '#65A30D'
                  : act.includes('renew')
                  ? '#6366F1'
                  : '#D97706';
                const statusLabel = act.includes('cancel')
                  ? 'Cancelled'
                  : act.includes('renegotiat')
                  ? 'Renegotiated'
                  : act.includes('renew')
                  ? 'Renewed'
                  : 'Reviewed';

                return (
                  <div
                    key={item.id}
                    className="sav-table-row"
                    onClick={() => item.contract_id && selectContract(item.contract_id)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <div
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 8,
                          backgroundColor: '#F4F4F2',
                          color: '#111111',
                          fontSize: 12,
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {item.vendor[0].toUpperCase()}
                      </div>
                      <span style={{ fontSize: 14, fontWeight: 600, color: '#111111', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.vendor}
                      </span>
                    </div>

                    <span style={{ fontSize: 13, color: '#8A8A8A' }}>{item.category}</span>

                    <span style={{ fontSize: 13, color: '#8A8A8A' }}>{formatShortDate(item.dateStr)}</span>

                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#111111' }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: dotColor }} />
                      <span>{statusLabel}</span>
                    </span>

                    <span
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        textAlign: 'right',
                        color: item.savedUSD > 0 ? '#15803D' : '#8A8A8A'
                      }}
                    >
                      {item.savedUSD > 0 ? `+${maskOrFormat(item.savedUSD)}` : '—'}
                    </span>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', color: '#8A8A8A' }}>
                      <ArrowUpRight size={15} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="sav-mobile-list">
              {filteredLedger.map(item => (
                <div
                  key={item.id}
                  onClick={() => item.contract_id && selectContract(item.contract_id)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 14,
                    backgroundColor: '#F4F4F2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#111111' }}>{item.vendor}</div>
                    <div style={{ fontSize: 12, color: '#8A8A8A' }}>
                      {formatShortDate(item.dateStr)} · {item.category}
                    </div>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: item.savedUSD > 0 ? '#15803D' : '#8A8A8A', flexShrink: 0 }}>
                    {item.savedUSD > 0 ? `+${maskOrFormat(item.savedUSD)}` : '—'}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </motion.section>

      {isLogModalOpen && (
        <LogSavingsModal
          contracts={enrichedContracts}
          initialPick={preselectedPick}
          today={today}
          currentSavedUSD={totalSavedUSD}
          annualTargetUSD={evaluatedGoals.annual.target}
          onClose={() => {
            setIsLogModalOpen(false);
            setPreselectedPick(null);
          }}
          onResolveCancel={resolveCancel}
          onResolveRenegotiate={resolveRenegotiate}
        />
      )}

      {isGoalsModalOpen && (
        <SavingsGoalsModal
          goals={savingsGoals}
          onSave={handleSaveGoals}
          onClose={() => setIsGoalsModalOpen(false)}
        />
      )}
    </div>
  );
}
