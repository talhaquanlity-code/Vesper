import React, { useMemo, useState, useRef, useEffect } from 'react';
import { motion, useSpring } from 'framer-motion';
import { ArrowUpRight, TrendingDown, PiggyBank, Filter, CheckCircle2, RotateCw, XCircle } from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { parseUTCDate } from '../engine/dateUtils.js';
import { MetricNumber } from '../components/MetricNumber.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { SegmentedControl } from '../components/ui/SegmentedControl.jsx';
import { haptics } from '../utils/haptics.js';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatShortDate(dateStr) {
  const d = parseUTCDate(dateStr);
  if (!d) return dateStr || '—';
  return `${d.getUTCDate()} ${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function DecisionBadge({ action }) {
  const act = (action || 'Resolved').toLowerCase();
  let label = action || 'Resolved';
  let badgeStyle = {
    background: 'var(--surface-3)',
    color: 'var(--ink-2)',
    border: '1px solid var(--card-border)'
  };
  let dotColor = 'var(--ink-3)';

  if (act.includes('cancel')) {
    label = 'Cancelled';
    badgeStyle = {
      background: 'rgba(22, 163, 74, 0.12)',
      color: '#15803D',
      border: '1px solid rgba(22, 163, 74, 0.25)'
    };
    dotColor = '#16A34A';
  } else if (act.includes('renegotiat')) {
    label = 'Renegotiated';
    badgeStyle = {
      background: 'rgba(14, 165, 233, 0.12)',
      color: '#0284C7',
      border: '1px solid rgba(14, 165, 233, 0.25)'
    };
    dotColor = '#0284C7';
  } else if (act.includes('renew')) {
    label = 'Renewed';
    badgeStyle = {
      background: 'rgba(99, 102, 241, 0.12)',
      color: '#4F46E5',
      border: '1px solid rgba(99, 102, 241, 0.25)'
    };
    dotColor = '#6366F1';
  } else if (act.includes('review')) {
    label = 'Reviewed';
    badgeStyle = {
      background: 'rgba(217, 119, 6, 0.12)',
      color: '#D97706',
      border: '1px solid rgba(217, 119, 6, 0.25)'
    };
    dotColor = '#D97706';
  } else if (act.includes('creat')) {
    label = 'Initial Entry';
    badgeStyle = {
      background: 'var(--surface-2)',
      color: 'var(--ink-3)',
      border: '1px solid var(--card-border)'
    };
    dotColor = 'var(--ink-4)';
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tabular"
      style={badgeStyle}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: dotColor }} />
      <span>{label}</span>
    </span>
  );
}

export function Savings() {
  const { allDecisionLog = [], enrichedContracts = [], selectContract } = useRadar();
  const { format, symbol, convert } = useCurrency();
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [decisionFilter, setDecisionFilter] = useState('all'); // 'all' | 'cancel' | 'renegotiate' | 'renew'
  const containerRef = useRef(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const springX = useSpring(0, { stiffness: 300, damping: 28 });
  const springY = useSpring(0, { stiffness: 300, damping: 28 });
  const isReduced = prefersReducedMotion();

  // Running cumulative total
  const { chartPoints, totalSavedVal, chronologicalTable, cancellationsCount, renegotiationsCount } = useMemo(() => {
    const forward = [...allDecisionLog].sort((a, b) => (a.timestamp > b.timestamp ? 1 : -1));
    let running = 0;
    let cancels = 0;
    let renegos = 0;
    const history = [];

    forward.forEach(entry => {
      const saved = Number(entry.cost_saved) || 0;
      if (saved > 0) {
        running += saved;
      }
      const act = (entry.action_taken || entry.decision_type || '').toLowerCase();
      if (act.includes('cancel')) cancels += 1;
      if (act.includes('renegotiat')) renegos += 1;

      history.push({
        ...entry,
        cumulative: running
      });
    });

    const points = history.filter(h => h.cumulative > 0);
    return {
      chartPoints: points,
      totalSavedVal: running,
      chronologicalTable: [...history].reverse(),
      cancellationsCount: cancels,
      renegotiationsCount: renegos
    };
  }, [allDecisionLog]);

  // Filtered chronological table
  const filteredDecisions = useMemo(() => {
    if (decisionFilter === 'all') return chronologicalTable;
    return chronologicalTable.filter(d => {
      const act = (d.action_taken || d.decision_type || '').toLowerCase();
      if (decisionFilter === 'cancel') return act.includes('cancel');
      if (decisionFilter === 'renegotiate') return act.includes('renegotiat');
      if (decisionFilter === 'renew') return act.includes('renew');
      return true;
    });
  }, [chronologicalTable, decisionFilter]);

  // SVG Chart dimensions
  const svgWidth = 840;
  const svgHeight = 220;
  const padLeft = 64;
  const padRight = 32;
  const padTop = 28;
  const padBottom = 34;
  const innerW = svgWidth - padLeft - padRight;
  const innerH = svgHeight - padTop - padBottom;
  const maxVal = Math.max(totalSavedVal, 20000);

  const calculatedCoords = useMemo(() => {
    if (chartPoints.length === 0) return [];
    const len = chartPoints.length;
    return chartPoints.map((pt, idx) => {
      const x = padLeft + (idx / Math.max(1, len - 1)) * innerW;
      const y = padTop + innerH - (pt.cumulative / maxVal) * innerH;
      return { x, y, pt };
    });
  }, [chartPoints, innerW, innerH, maxVal]);

  const pathD = useMemo(() => {
    if (calculatedCoords.length === 0) {
      return `M ${padLeft} ${padTop + innerH} L ${padLeft + innerW} ${padTop + innerH}`;
    }
    const coordsStr = calculatedCoords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`);
    return `M ${coordsStr.join(' L ')}`;
  }, [calculatedCoords]);

  const areaD = useMemo(() => {
    if (calculatedCoords.length === 0) return '';
    const coordsStr = calculatedCoords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`);
    return `M ${padLeft} ${padTop + innerH} L ${coordsStr.join(' L ')} L ${padLeft + innerW} ${padTop + innerH} Z`;
  }, [calculatedCoords, innerW, innerH, padLeft, padTop]);

  const latestCoord = calculatedCoords.length > 0 ? calculatedCoords[calculatedCoords.length - 1] : null;

  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    springX.set(mouseX + 12);
    springY.set(mouseY - 30);

    const relativeX = (mouseX / rect.width) * svgWidth;
    let closest = null;
    let minDist = Infinity;

    calculatedCoords.forEach(c => {
      const dist = Math.abs(c.x - relativeX);
      if (dist < minDist && dist < 45) {
        minDist = dist;
        closest = c.pt;
      }
    });

    setHoveredPoint(closest);
  };

  const filterOptions = [
    { id: 'all', label: 'All Decisions' },
    { id: 'cancel', label: 'Cancelled' },
    { id: 'renegotiate', label: 'Renegotiated' },
    { id: 'renew', label: 'Renewed' }
  ];

  return (
    <motion.div
      initial={isReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="flex flex-col gap-6"
    >
      {/* Hero Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="vesper-stat-card p-6 rounded-3xl bg-[var(--surface-1)] shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-3)]">Cumulative Value Saved</span>
          <div className="text-4xl font-extrabold text-emerald-500 my-2 tabular">
            {symbol}<MetricNumber value={convert(totalSavedVal)} formatter={(v) => Math.round(v).toLocaleString()} />
          </div>
          <span className="text-xs text-[var(--ink-3)] font-medium">Preserved capital from active interventions</span>
        </div>

        <div className="vesper-stat-card p-6 rounded-3xl bg-[var(--surface-1)] shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-3)]">Cancellations</span>
          <div className="text-4xl font-extrabold text-[var(--ink)] my-2 tabular">
            {cancellationsCount}
          </div>
          <span className="text-xs text-[var(--ink-3)] font-medium">Auto-renewals prevented by formal notice</span>
        </div>

        <div className="vesper-stat-card p-6 rounded-3xl bg-[var(--surface-1)] shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-3)]">Renegotiations</span>
          <div className="text-4xl font-extrabold text-[#CBF537] my-2 tabular">
            {renegotiationsCount}
          </div>
          <span className="text-xs text-[var(--ink-3)] font-medium">Contracts secured at renegotiated rates</span>
        </div>
      </div>

      {/* Cumulative Savings Interactive Area Chart */}
      <div
        ref={containerRef}
        className="vesper-calendar-card p-6 rounded-3xl bg-[var(--surface-1)] shadow-sm relative overflow-hidden"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredPoint(null)}
      >
        <div className="mb-4">
          <h3 className="text-lg font-bold text-[var(--ink)] m-0">Cumulative Savings Trajectory</h3>
          <p className="text-xs text-[var(--ink-3)] m-0 mt-0.5">
            Realized annual cost reductions over historical notice decision timeline
          </p>
        </div>

        <div className="w-full overflow-x-auto" data-lenis-prevent="true">
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto block min-w-[640px]">
            <defs>
              <linearGradient id="savingsAreaGlow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Grid Lines */}
            <line x1={padLeft} y1={padTop} x2={svgWidth - padRight} y2={padTop} stroke="var(--surface-3)" strokeWidth="1" />
            <line x1={padLeft} y1={padTop + innerH / 2} x2={svgWidth - padRight} y2={padTop + innerH / 2} stroke="var(--surface-3)" strokeWidth="1" />
            <line x1={padLeft} y1={padTop + innerH} x2={svgWidth - padRight} y2={padTop + innerH} stroke="var(--surface-3)" strokeWidth="1" />

            {/* Y-axis Labels */}
            <text x={padLeft - 12} y={padTop + 4} textAnchor="end" fill="var(--ink-3)" fontSize="11" fontWeight="600" className="tabular">
              {format(maxVal, { compact: true })}
            </text>
            <text x={padLeft - 12} y={padTop + innerH / 2 + 4} textAnchor="end" fill="var(--ink-3)" fontSize="11" fontWeight="600" className="tabular">
              {format(maxVal / 2, { compact: true })}
            </text>
            <text x={padLeft - 12} y={padTop + innerH + 4} textAnchor="end" fill="var(--ink-3)" fontSize="11" fontWeight="600" className="tabular">
              {symbol}0
            </text>

            {/* Area Fill */}
            {areaD && <path d={areaD} fill="url(#savingsAreaGlow)" />}

            {/* Trajectory Line */}
            <motion.path
              d={pathD}
              fill="none"
              stroke="#10B981"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={isReduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
            />

            {/* Live Point Pulsing Marker */}
            {latestCoord && (
              <g transform={`translate(${latestCoord.x}, ${latestCoord.y})`}>
                <circle r="5" fill="#10B981" />
                <circle r="9" fill="none" stroke="#10B981" strokeWidth="1.5" className="animate-ping opacity-60" />
              </g>
            )}
          </svg>
        </div>

        {/* Hover Tooltip Card */}
        {hoveredPoint && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={spring.snappy}
            className="absolute pointer-events-none z-50 p-3 rounded-2xl bg-[#0F1117] text-white shadow-xl min-w-[200px]"
            style={{ x: springX, y: springY }}
          >
            <div className="text-[11px] text-white/60 font-medium">
              {formatShortDate(hoveredPoint.decision_date || hoveredPoint.timestamp)}
            </div>
            <div className="text-sm font-extrabold text-white my-1 tabular">
              Cumulative: {format(hoveredPoint.cumulative)}
            </div>
            <div className="text-xs text-emerald-400 font-semibold">
              +{format(hoveredPoint.cost_saved || 0)} saved ({hoveredPoint.vendor_name || 'Vendor'})
            </div>
          </motion.div>
        )}
      </div>

      {/* Decision Audit Trail Timeline */}
      <div className="vesper-ledger-card p-6 rounded-3xl bg-[var(--surface-1)] shadow-sm flex flex-col gap-5">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h3 className="text-lg font-bold text-[var(--ink)] m-0">Decision Audit Trail</h3>
            <p className="text-xs text-[var(--ink-3)] m-0 mt-0.5">
              Chronological log of verified resolutions with verified financial delta
            </p>
          </div>

          <SegmentedControl
            options={filterOptions}
            value={decisionFilter}
            onChange={(val) => {
              setDecisionFilter(val);
              haptics.impactLight();
            }}
            layoutId="savings-filter-chip"
          />
        </div>

        {filteredDecisions.length === 0 ? (
          <div className="py-12 text-center text-sm text-[var(--ink-3)]">
            No decisions match the selected filter.
          </div>
        ) : (
          <div style={{ position: 'relative', paddingLeft: 40, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Perfectly centered continuous timeline line */}
            <div
              style={{
                position: 'absolute',
                left: 17,
                top: 24,
                bottom: 24,
                width: 2,
                backgroundColor: 'var(--surface-3)',
                zIndex: 0
              }}
            />

            {filteredDecisions.map((item) => {
              const contract = enrichedContracts.find(c => c.id === item.contract_id);
              const vendor = item.vendor_name || contract?.vendor_name || 'Vendor';
              const saved = Number(item.cost_saved) || 0;
              const action = item.action_taken || item.decision_type || 'Resolved';
              const act = action.toLowerCase();

              let nodeBg = '#64748B';
              let NodeIcon = CheckCircle2;
              if (act.includes('cancel')) {
                nodeBg = '#16A34A';
                NodeIcon = CheckCircle2;
              } else if (act.includes('renegotiat')) {
                nodeBg = '#0284C7';
                NodeIcon = CheckCircle2;
              } else if (act.includes('renew')) {
                nodeBg = '#6366F1';
                NodeIcon = RotateCw;
              } else if (act.includes('review')) {
                nodeBg = '#D97706';
                NodeIcon = RotateCw;
              }

              return (
                <div
                  key={item.id}
                  onClick={() => item.contract_id && selectContract(item.contract_id)}
                  style={{
                    position: 'relative',
                    padding: 16,
                    borderRadius: 16,
                    backgroundColor: 'var(--surface-1)',
                    border: '1px solid var(--card-border)',
                    boxShadow: 'var(--shadow-card)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                    cursor: 'pointer',
                    transition: 'border 140ms ease, box-shadow 140ms ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--card-border-hover)';
                    e.currentTarget.style.backgroundColor = 'var(--surface-2)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--card-border)';
                    e.currentTarget.style.backgroundColor = 'var(--surface-1)';
                  }}
                >
                  {/* Exactly centered timeline node marker */}
                  <div
                    style={{
                      position: 'absolute',
                      left: -32,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      backgroundColor: nodeBg,
                      boxShadow: '0 0 0 4px var(--surface-1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 2
                    }}
                  >
                    <NodeIcon size={11} color="#FFFFFF" strokeWidth={3} />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        backgroundColor: 'var(--surface-2)',
                        border: '1px solid var(--card-border)',
                        fontWeight: 800,
                        fontSize: 13,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        color: 'var(--ink)'
                      }}
                    >
                      {vendor[0].toUpperCase()}
                    </div>

                    <div style={{ minWidth: 0, overflow: 'hidden' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 800, fontSize: 14, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {vendor}
                        </span>
                        <DecisionBadge action={action} />
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {formatShortDate(item.decision_date || item.timestamp)} &middot; {item.notes || 'Resolution confirmed on record.'}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div
                      className="tabular"
                      style={{
                        fontWeight: 800,
                        fontSize: 14,
                        color: saved > 0 ? '#16A34A' : 'var(--ink-3)'
                      }}
                    >
                      {saved > 0 ? `+${format(saved)}` : '—'}
                    </div>
                    <div
                      className="tabular"
                      style={{
                        fontSize: 11,
                        color: 'var(--ink-3)',
                        fontWeight: 500,
                        marginTop: 2
                      }}
                    >
                      Running: {format(item.cumulative || 0)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
}
