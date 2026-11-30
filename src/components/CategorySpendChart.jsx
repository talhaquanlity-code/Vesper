import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Layers, Shield, Building2, PhoneCall, Briefcase, HelpCircle } from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';

const CATEGORY_COLORS = {
  SaaS: '#C9F31D',            // Signature Lime
  'Vendor Retainer': '#0284C7', // Sky Blue
  Lease: '#6366F1',           // Indigo
  Insurance: '#10B981',       // Emerald
  Telecom: '#D97706',         // Amber
  Other: '#64748B'            // Slate
};

const CATEGORY_ICONS = {
  SaaS: Layers,
  'Vendor Retainer': Briefcase,
  Lease: Building2,
  Insurance: Shield,
  Telecom: PhoneCall,
  Other: HelpCircle
};

export function CategorySpendChart() {
  const { enrichedContracts = [] } = useRadar();
  const { format } = useCurrency();
  const isReduced = prefersReducedMotion();

  const { categoryData, totalSpend } = useMemo(() => {
    const active = enrichedContracts.filter(c => c.status === 'Active');
    const totals = {};
    let total = 0;

    active.forEach(c => {
      const cat = c.category || 'Other';
      const val = c.annualized_value || 0;
      if (!totals[cat]) {
        totals[cat] = { name: cat, totalValue: 0, count: 0 };
      }
      totals[cat].totalValue += val;
      totals[cat].count += 1;
      total += val;
    });

    const list = Object.values(totals)
      .map(item => ({
        ...item,
        percentage: total > 0 ? (item.totalValue / total) * 100 : 0,
        color: CATEGORY_COLORS[item.name] || '#64748B',
        Icon: CATEGORY_ICONS[item.name] || HelpCircle
      }))
      .sort((a, b) => b.totalValue - a.totalValue);

    return { categoryData: list, totalSpend: total };
  }, [enrichedContracts]);

  return (
    <div
      className="vesper-insight-card"
      style={{
        borderRadius: 24,
        backgroundColor: 'var(--surface-1)',
        border: '1px solid var(--card-border)',
        boxShadow: 'var(--shadow-card)',
        padding: '20px 22px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', color: 'var(--ink-3)', textTransform: 'uppercase' }}>
            Portfolio Allocation
          </span>
          <h4 style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)', margin: '2px 0 0 0' }}>
            Category Spend Breakdown
          </h4>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: 11, color: 'var(--ink-3)', display: 'block' }}>Total Commitments</span>
          <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--ink)' }} className="tabular">
            {format(totalSpend)}/yr
          </span>
        </div>
      </div>

      {/* Segmented Multi-color Distribution Bar */}
      <div
        style={{
          width: '100%',
          height: 10,
          borderRadius: 'var(--radius-pill)',
          backgroundColor: 'var(--surface-3)',
          display: 'flex',
          overflow: 'hidden',
          gap: 2
        }}
      >
        {categoryData.map((cat) => (
          <motion.div
            key={cat.name}
            initial={isReduced ? false : { width: 0 }}
            animate={{ width: `${cat.percentage}%` }}
            transition={spring.smooth}
            style={{
              height: '100%',
              backgroundColor: cat.color,
              minWidth: cat.percentage > 0 ? 3 : 0
            }}
            title={`${cat.name}: ${cat.percentage.toFixed(1)}%`}
          />
        ))}
      </div>

      {/* Category Rows */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {categoryData.slice(0, 5).map((cat) => {
          const Icon = cat.Icon;
          return (
            <div
              key={cat.name}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 0',
                borderBottom: '1px solid var(--surface-2)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    backgroundColor: 'var(--surface-2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: cat.color === '#C9F31D' ? '#65A30D' : cat.color
                  }}
                >
                  <Icon size={15} strokeWidth={2} />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>
                    {cat.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ink-3)' }}>
                    {cat.count} {cat.count === 1 ? 'contract' : 'contracts'}
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)' }} className="tabular">
                  {format(cat.totalValue)}/yr
                </div>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-3)' }} className="tabular">
                  {cat.percentage.toFixed(1)}%
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
