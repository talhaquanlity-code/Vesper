import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { parseUTCDate } from '../engine/dateUtils.js';
import { HeroLimeCard } from '../components/HeroLimeCard.jsx';
import { DecisionCalendar } from '../components/DecisionCalendar.jsx';
import { UpNextList } from '../components/UpNextList.jsx';
import { LedgerCard } from '../components/LedgerCard.jsx';
import { InsightColumn } from '../components/InsightColumn.jsx';
import { CategorySpendChart } from '../components/CategorySpendChart.jsx';
import { MetricNumber } from '../components/MetricNumber.jsx';
import { SpotlightCard } from '../components/ui/SpotlightCard.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatShortDate(dateStr) {
  const d = parseUTCDate(dateStr);
  if (!d) return dateStr || '—';
  return `${d.getUTCDate()} ${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function Radar() {
  const {
    headlineMetrics,
    riskWindow,
    setRiskWindow,
    filteredContracts,
    selectContract,
    setView,
    setFilters,
    filters,
    selectedContractId,
    allDecisionLog
  } = useRadar();

  const [selectedWeek, setSelectedWeek] = useState(null);
  const isReduced = prefersReducedMotion();
  const { convert, symbol, format } = useCurrency();

  // Active contracts
  const activeContracts = useMemo(() => {
    return filteredContracts.filter(c => c.status === 'Active');
  }, [filteredContracts]);

  // Critical contracts
  const criticalContracts = useMemo(() => {
    return activeContracts
      .filter(c => c.urgency_tier === 'Critical')
      .sort((a, b) => a.days_until_notice - b.days_until_notice);
  }, [activeContracts]);

  const mostAtRiskOwner = criticalContracts.length > 0 ? criticalContracts[0].owner_name : null;

  const nextCriticalDate = criticalContracts.length > 0
    ? formatShortDate(criticalContracts[0].drop_dead_date)
    : 'None pending';

  // Missed contracts (past notice)
  const missedContracts = useMemo(() => {
    return activeContracts.filter(c => c.days_until_notice < 0);
  }, [activeContracts]);

  // Monthly recurring spend
  const monthlyRecurringSpend = useMemo(() => {
    return activeContracts.reduce((sum, c) => sum + (c.monthly_equivalent || 0), 0);
  }, [activeContracts]);

  const annualizedTotalSpend = useMemo(() => {
    return activeContracts.reduce((sum, c) => sum + (c.annualized_value || 0), 0);
  }, [activeContracts]);

  // Savings count
  const savingsDecisionsCount = useMemo(() => {
    return (allDecisionLog || []).filter(
      d => d.decision_type === 'cancel' || d.decision_type === 'renegotiate'
    ).length;
  }, [allDecisionLog]);

  // Generate 8-point weekly exposure sparkline data for hero card
  const weeklySparkData = useMemo(() => {
    const points = [];
    for (let i = 0; i < 8; i++) {
      const minD = i * 7;
      const maxD = (i + 1) * 7 - 1;
      const amount = activeContracts
        .filter(c => c.days_until_notice >= minD && c.days_until_notice <= maxD)
        .reduce((sum, c) => sum + (c.annualized_value || 0), 0);
      points.push({ week: i + 1, amount });
    }
    return points;
  }, [activeContracts]);

  return (
    <motion.div
      initial={isReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="vesper-radar-view"
    >
      {/* Row 1: Hero Exposure Card (5 cols) + 2x2 Metric Cluster (7 cols) */}
      <div className="radar-hero-grid">
        {/* Hero Exposure Card: 5 columns */}
        <motion.div
          className="hero-card-col"
          initial={isReduced ? false : { y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ ...spring.soft, delay: 0.16 }}
        >
          <HeroLimeCard
            spendAtRisk={headlineMetrics.atRiskSum}
            daysWindow={riskWindow}
            onWindowChange={setRiskWindow}
            contractsCount={headlineMetrics.atRiskCount}
            criticalCount={criticalContracts.length}
            weeklyData={weeklySparkData}
            onArrowClick={() => setSelectedWeek(null)}
          />
        </motion.div>

        {/* 2x2 Metric Cluster: 7 columns with Spotlight follow-cursor border glow */}
        <div className="stats-2x2-grid">
          {/* Stat 1: Monthly Recurring Spend */}
          <motion.div
            initial={isReduced ? false : { y: 12, opacity: 0, scale: 0.97, filter: 'blur(5px)' }}
            animate={{ y: 0, opacity: 1, scale: 1, filter: 'blur(0px)' }}
            transition={{ ...spring.soft, delay: 0.14 }}
            whileHover={isReduced ? {} : { y: -3 }}
          >
            <SpotlightCard className="vesper-stat-card h-full">
              <div className="stat-label-row">
                <span className="stat-card-title">Monthly recurring spend</span>
                <div className="stat-arrow-circle">
                  <ArrowUpRight size={13} strokeWidth={2} />
                </div>
              </div>
              <div className="stat-figure-row">
                <span className="stat-figure-curr">{symbol}</span>
                <MetricNumber
                  value={convert(monthlyRecurringSpend)}
                  formatter={(v) => Math.round(v).toLocaleString()}
                  className="stat-figure-num"
                />
              </div>
              <div className="stat-context-row tabular">
                {format(annualizedTotalSpend)}/yr annualised
              </div>
            </SpotlightCard>
          </motion.div>

          {/* Stat 2: Critical Deadlines */}
          <motion.div
            initial={isReduced ? false : { y: 12, opacity: 0, scale: 0.97, filter: 'blur(5px)' }}
            animate={{ y: 0, opacity: 1, scale: 1, filter: 'blur(0px)' }}
            transition={{ ...spring.soft, delay: 0.20 }}
            whileHover={isReduced ? {} : { y: -3 }}
            whileTap={isReduced ? {} : { scale: 0.985 }}
            onClick={() => {
              setFilters({ ...filters, tier: 'Critical' });
              setView('contracts');
              haptics.impactLight();
            }}
          >
            <SpotlightCard
              spotlightColor="rgba(244, 63, 94, 0.12)"
              className="vesper-stat-card clickable-stat h-full"
            >
              <div className="stat-label-row">
                <span className="stat-card-title">Critical deadlines</span>
                <div className="stat-arrow-circle stat-arrow-rose">
                  <ArrowUpRight size={13} strokeWidth={2} />
                </div>
              </div>
              <div className="stat-figure-row" style={{ color: '#F43F5E' }}>
                <MetricNumber
                  value={criticalContracts.length}
                  className="stat-figure-num"
                  style={{ color: '#F43F5E' }}
                />
              </div>
              <div className="stat-context-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Next: {nextCriticalDate}</span>
                {mostAtRiskOwner && (
                  <div className="stat-owner-risk-avatar" title={`Most at risk owner: ${mostAtRiskOwner}`}>
                    {mostAtRiskOwner[0].toUpperCase()}
                  </div>
                )}
              </div>
            </SpotlightCard>
          </motion.div>

          {/* Stat 3: Total Saved */}
          <motion.div
            initial={isReduced ? false : { y: 12, opacity: 0, scale: 0.97, filter: 'blur(5px)' }}
            animate={{ y: 0, opacity: 1, scale: 1, filter: 'blur(0px)' }}
            transition={{ ...spring.soft, delay: 0.26 }}
            whileHover={isReduced ? {} : { y: -3 }}
            whileTap={isReduced ? {} : { scale: 0.985 }}
            onClick={() => {
              setView('savings');
              haptics.impactLight();
            }}
          >
            <SpotlightCard
              spotlightColor="rgba(16, 185, 129, 0.12)"
              className="vesper-stat-card clickable-stat h-full"
            >
              <div className="stat-label-row">
                <span className="stat-card-title">Total saved</span>
                <div className="stat-arrow-circle stat-arrow-emerald">
                  <ArrowUpRight size={13} strokeWidth={2} />
                </div>
              </div>
              <div className="stat-figure-row" style={{ color: '#10B981' }}>
                <span className="stat-figure-curr" style={{ color: '#10B981' }}>{symbol}</span>
                <MetricNumber
                  value={convert(headlineMetrics.totalSaved)}
                  formatter={(v) => Math.round(v).toLocaleString()}
                  className="stat-figure-num"
                  style={{ color: '#10B981' }}
                />
              </div>
              <div className="stat-context-row">
                from {savingsDecisionsCount} {savingsDecisionsCount === 1 ? 'decision' : 'decisions'}
              </div>
            </SpotlightCard>
          </motion.div>

          {/* Stat 4: Already Locked In */}
          <motion.div
            initial={isReduced ? false : { y: 12, opacity: 0, scale: 0.97, filter: 'blur(5px)' }}
            animate={{ y: 0, opacity: 1, scale: 1, filter: 'blur(0px)' }}
            transition={{ ...spring.soft, delay: 0.32 }}
            whileHover={isReduced ? {} : { y: -3 }}
          >
            <SpotlightCard className="vesper-stat-card h-full">
              <div className="stat-label-row">
                <span className="stat-card-title">Already locked in</span>
                <div className="stat-arrow-circle">
                  <ArrowUpRight size={13} strokeWidth={2} />
                </div>
              </div>
              <div className="stat-figure-row" style={{ color: 'var(--ink-2)' }}>
                <span className="stat-figure-curr" style={{ color: 'var(--ink-2)' }}>{symbol}</span>
                <MetricNumber
                  value={convert(headlineMetrics.lockedInSpend)}
                  formatter={(v) => Math.round(v).toLocaleString()}
                  className="stat-figure-num"
                  style={{ color: 'var(--ink-2)' }}
                />
              </div>
              <div className="stat-context-row tabular">
                {missedContracts.length} {missedContracts.length === 1 ? 'contract' : 'contracts'} past notice
              </div>
            </SpotlightCard>
          </motion.div>
        </div>
      </div>

      {/* Row 2: Full Width Decision Calendar Card (280px chart height) */}
      <motion.div
        className="radar-calendar-row"
        initial={isReduced ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...spring.soft, delay: 0.44 }}
      >
        <DecisionCalendar
          selectedWeek={selectedWeek}
          onSelectWeek={setSelectedWeek}
        />
      </motion.div>

      {/* Row 3: Ledger Card (8 cols) & Side Column (4 cols) */}
      <div className="radar-bottom-grid">
        <motion.div
          className="bottom-grid-ledger"
          initial={isReduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...spring.soft, delay: 0.52 }}
        >
          <LedgerCard
            onSelectContract={selectContract}
            selectedContractId={selectedContractId}
            selectedWeek={selectedWeek}
            onClearWeek={() => setSelectedWeek(null)}
          />
        </motion.div>

        <motion.div
          className="bottom-grid-side"
          initial={isReduced ? false : { opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ ...spring.soft, delay: 0.50 }}
        >
          <UpNextList onSelectContract={selectContract} />
          <CategorySpendChart />
          <InsightColumn />
        </motion.div>
      </div>
    </motion.div>
  );
}
