import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, useSpring } from 'framer-motion';
import { Download } from 'lucide-react';
import gsap from 'gsap';
import { useRadar } from '../store/radarContext.jsx';
import { addCalendarDays, parseUTCDate } from '../engine/dateUtils.js';
import { generateSpendAtRiskCSV } from '../engine/csv.js';
import { useCurrency } from '../store/currencyContext.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDayMonth(dateStr) {
  const d = parseUTCDate(dateStr);
  if (!d) return '';
  return `${String(d.getUTCDate()).padStart(2, '0')} ${SHORT_MONTHS[d.getUTCMonth()]}`;
}

// Generates an SVG path for a bar with smooth top-rounded corners (rx="8")
function getBarPath(x, y, w, h, r = 8) {
  if (h <= 0) return '';
  const radius = Math.min(r, h / 2, w / 2);
  return `M ${x} ${y + h} L ${x} ${y + radius} Q ${x} ${y} ${x + radius} ${y} L ${x + w - radius} ${y} Q ${x + w} ${y} ${x + w} ${y + radius} L ${x + w} ${y + h} Z`;
}

export function DecisionCalendar({ selectedWeek, onSelectWeek }) {
  const { filteredContracts = [], enrichedContracts = [], today, riskWindow = 60 } = useRadar();
  const { format, symbol } = useCurrency();
  const [hoveredWeek, setHoveredWeek] = useState(null);
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const containerRef = useRef(null);
  const barsGroupRef = useRef(null);

  const handleExportCSV = () => {
    const listToExport = enrichedContracts.length > 0 ? enrichedContracts : filteredContracts;
    const csvContent = generateSpendAtRiskCSV(listToExport, riskWindow, today);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vesper_spend_at_risk_${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    haptics.notificationSuccess();
  };

  // Floating cursor spring tooltip
  const springX = useSpring(0, { stiffness: 320, damping: 30 });
  const springY = useSpring(0, { stiffness: 320, damping: 30 });

  const isReduced = prefersReducedMotion();

  // 17 weeks + past missed contracts
  const calendarData = useMemo(() => {
    const missedContracts = filteredContracts.filter(c => c.status === 'Active' && c.days_until_notice < 0);
    const missedTotal = missedContracts.reduce((sum, c) => sum + (c.annualized_value || 0), 0);

    const weeks = [];
    for (let w = 1; w <= 17; w++) {
      const minDay = (w - 1) * 7;
      const maxDay = w * 7 - 1;
      const startDate = addCalendarDays(today, minDay);
      const endDate = addCalendarDays(today, maxDay);

      const contracts = filteredContracts.filter(
        c => c.status === 'Active' && c.days_until_notice >= minDay && c.days_until_notice <= maxDay
      );

      const critical = contracts.filter(c => c.urgency_tier === 'Critical');
      const action = contracts.filter(c => c.urgency_tier === 'Action Window');
      const safe = contracts.filter(c => c.urgency_tier === 'Safe');

      const criticalSum = critical.reduce((s, c) => s + (c.annualized_value || 0), 0);
      const actionSum = action.reduce((s, c) => s + (c.annualized_value || 0), 0);
      const safeSum = safe.reduce((s, c) => s + (c.annualized_value || 0), 0);
      const total = criticalSum + actionSum + safeSum;

      weeks.push({
        weekNum: w,
        minDay,
        maxDay,
        startDate,
        endDate,
        label: formatDayMonth(startDate),
        contracts,
        criticalSum,
        actionSum,
        safeSum,
        total
      });
    }

    const maxWeekTotal = Math.max(
      missedTotal,
      ...weeks.map(w => w.total),
      50000
    );

    return { missedContracts, missedTotal, weeks, maxWeekTotal };
  }, [filteredContracts, today]);

  // Chart Dimensions (280px height)
  const height = 280;
  const topPad = 36;
  const bottomPad = 42;
  const chartHeight = height - topPad - bottomPad;
  const colWidth = 36;
  const colGap = 8;
  const pastWidth = 44;
  const pastGap = 20;
  const leftPad = 64;
  const startX = leftPad + pastWidth + pastGap;
  const totalSvgWidth = startX + 17 * (colWidth + colGap) + 24;

  const getY = (val) => chartHeight - (val / calendarData.maxWeekTotal) * chartHeight;

  // Lightweight bar reveal animation
  useEffect(() => {
    if (isReduced || !barsGroupRef.current) return;

    const bars = barsGroupRef.current.querySelectorAll('.bar-visual');
    if (!bars.length) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        bars,
        { scaleY: 0, transformOrigin: 'bottom' },
        {
          scaleY: 1,
          duration: 0.65,
          ease: 'power3.out',
          stagger: 0.025
        }
      );
    });

    return () => ctx.revert();
  }, [calendarData, isReduced]);

  // Handle Mouse Movement for Tooltip
  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    springX.set(x + 14);
    springY.set(y - 70);
  };

  const handleBarEnter = (weekItem) => {
    setHoveredWeek(weekItem);
    setTooltipVisible(true);
  };

  const handleBarLeave = () => {
    setHoveredWeek(null);
    setTooltipVisible(false);
  };

  const handleBarClick = (weekItem) => {
    if (selectedWeek?.weekNum === weekItem?.weekNum) {
      onSelectWeek?.(null);
    } else {
      onSelectWeek?.(weekItem);
    }
  };

  const isDimmed = (item) => {
    if (hoveredWeek) {
      if (hoveredWeek === 'past') return item !== 'past';
      return hoveredWeek.weekNum !== item?.weekNum;
    }
    if (selectedWeek) {
      if (selectedWeek === 'past') return item !== 'past';
      return selectedWeek.weekNum !== item?.weekNum;
    }
    return false;
  };

  return (
    <div
      ref={containerRef}
      className="vesper-calendar-card"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleBarLeave}
    >
      {/* Header & Legend */}
      <div className="calendar-header-row">
        <div>
          <h2 className="title-section" style={{ margin: 0, color: 'var(--ink)' }}>Decision calendar</h2>
          <p className="body-text" style={{ fontSize: 13, color: 'var(--ink-3)', marginTop: 2 }}>
            Annual spend at notice deadline, next 17 weeks
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          {/* Legend: 4 subtle dot indicators + clean typography */}
          <div className="calendar-legend">
            <div className="legend-item">
              <span className="legend-dot" style={{ backgroundColor: '#F43F5E' }} />
              <span>Critical</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot" style={{ backgroundColor: '#F59E0B' }} />
              <span>Action</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot" style={{ backgroundColor: '#10B981' }} />
              <span>Safe</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot" style={{ backgroundColor: '#94A3B8' }} />
              <span>Missed</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="btn-secondary"
            style={{
              height: 32,
              padding: '0 12px',
              borderRadius: 'var(--radius-pill)',
              fontSize: 12,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6
            }}
            title="Download CSV report of all contracts with notice deadlines in risk window"
          >
            <Download size={13} strokeWidth={2} />
            <span>Export report</span>
          </button>
        </div>
      </div>

      {/* Horizontally responsive touch-friendly scrolling container with custom hidden scrollbar */}
      <div className="calendar-scroll-canvas scrollbar-none overflow-x-auto">
        <div style={{ minWidth: 720 }}>
          <svg
            width={totalSvgWidth}
            height={height}
            viewBox={`0 0 ${totalSvgWidth} ${height}`}
            style={{ display: 'block', overflow: 'visible', minWidth: '720px' }}
          >
          {/* Background Soft Week Bands */}
          <g>
            {calendarData.weeks.map((w, idx) => {
              const x = startX + idx * (colWidth + colGap);
              const isEven = idx % 2 === 0;
              return (
                <rect
                  key={`band-${w.weekNum}`}
                  x={x - colGap / 2}
                  y={topPad}
                  width={colWidth + colGap}
                  height={chartHeight}
                  fill={isEven ? 'var(--surface-2)' : 'transparent'}
                  rx="6"
                  opacity="0.5"
                />
              );
            })}
          </g>

          {/* Y-Axis Value Labels in Plus Jakarta Sans */}
          <g>
            <text x={leftPad - 12} y={topPad + 10} textAnchor="end" fill="var(--ink-3)" fontSize="11" fontWeight="600" className="tabular tabular-nums">
              {format(calendarData.maxWeekTotal, { compact: true })}
            </text>
            <text x={leftPad - 12} y={topPad + chartHeight / 2 + 4} textAnchor="end" fill="var(--ink-3)" fontSize="11" fontWeight="600" className="tabular tabular-nums">
              {format(calendarData.maxWeekTotal / 2, { compact: true })}
            </text>
            <text x={leftPad - 12} y={topPad + chartHeight} textAnchor="end" fill="var(--ink-3)" fontSize="11" fontWeight="600" className="tabular tabular-nums">
              {symbol}0
            </text>
          </g>

          {/* Bars Group */}
          <g ref={barsGroupRef}>
            {/* Past Missed Column */}
            <g
              transform={`translate(${leftPad}, ${topPad})`}
              style={{
                cursor: 'pointer',
                opacity: isDimmed('past') ? 0.35 : 1,
                transition: 'opacity 200ms ease'
              }}
              onMouseEnter={() => handleBarEnter('past')}
              onMouseLeave={handleBarLeave}
              onClick={() => handleBarClick('past')}
            >
              <g
                className="bar-visual"
                style={{
                  transform: hoveredWeek === 'past' ? 'translateY(-4px)' : 'none',
                  transition: 'transform 180ms ease'
                }}
              >
                <path
                  d={getBarPath(0, getY(calendarData.missedTotal), pastWidth, chartHeight - getY(calendarData.missedTotal), 6)}
                  fill="var(--missed)"
                />
                {selectedWeek === 'past' && (
                  <rect
                    x="0"
                    y={getY(calendarData.missedTotal)}
                    width={pastWidth}
                    height="3"
                    fill="var(--lime)"
                    rx="1.5"
                  />
                )}
              </g>
              <text
                x={pastWidth / 2}
                y={chartHeight + 20}
                textAnchor="middle"
                fill="var(--ink-3)"
                fontSize="11"
                fontWeight="600"
                className="tabular"
              >
                Missed
              </text>
            </g>

            {/* 17 Forward Weeks */}
            {calendarData.weeks.map((w, idx) => {
              const x = startX + idx * (colWidth + colGap);
              const totalH = chartHeight - getY(w.total);
              const critH = (w.criticalSum / calendarData.maxWeekTotal) * chartHeight;
              const actH = (w.actionSum / calendarData.maxWeekTotal) * chartHeight;
              const safeH = (w.safeSum / calendarData.maxWeekTotal) * chartHeight;

              const isCurrentHovered = hoveredWeek?.weekNum === w.weekNum;
              const isCurrentSelected = selectedWeek?.weekNum === w.weekNum;
              const isCurrentWeek = w.weekNum === 1;

              const hasCrit = critH > 0;
              const hasAct = actH > 0;
              const hasSafe = safeH > 0;

              return (
                <g
                  key={`week-${w.weekNum}`}
                  transform={`translate(${x}, ${topPad})`}
                  style={{
                    cursor: 'pointer',
                    opacity: isDimmed(w) ? 0.35 : 1,
                    transition: 'opacity 200ms ease',
                    scrollSnapAlign: idx % 4 === 0 ? 'start' : 'none'
                  }}
                  onMouseEnter={() => handleBarEnter(w)}
                  onMouseLeave={handleBarLeave}
                  onClick={() => handleBarClick(w)}
                >
                  {/* Invisible hit area */}
                  <rect
                    x={-colGap / 2}
                    y="0"
                    width={colWidth + colGap}
                    height={chartHeight + bottomPad}
                    fill="transparent"
                  />

                  {/* Stacked Bar Segments with smooth rx=6 rounded tops */}
                  {w.total > 0 && (
                    <g
                      className="bar-visual"
                      style={{
                        transform: isCurrentHovered ? 'translateY(-4px)' : 'none',
                        transition: 'transform 180ms ease'
                      }}
                    >
                      {/* Safe segment (bottom) */}
                      {hasSafe && (
                        !hasAct && !hasCrit ? (
                          <path
                            d={getBarPath(0, chartHeight - safeH, colWidth, safeH, 8)}
                            fill="var(--safe)"
                          />
                        ) : (
                          <rect
                            x="0"
                            y={chartHeight - safeH}
                            width={colWidth}
                            height={safeH}
                            fill="var(--safe)"
                          />
                        )
                      )}

                      {/* Action segment (middle) */}
                      {hasAct && (
                        !hasCrit ? (
                          <path
                            d={getBarPath(0, chartHeight - safeH - actH, colWidth, actH, 8)}
                            fill="var(--action)"
                          />
                        ) : (
                          <rect
                            x="0"
                            y={chartHeight - safeH - actH}
                            width={colWidth}
                            height={actH}
                            fill="var(--action)"
                          />
                        )
                      )}

                      {/* Critical segment (top) */}
                      {hasCrit && (
                        <path
                          d={getBarPath(0, chartHeight - totalH, colWidth, critH, 8)}
                          fill="var(--critical)"
                        />
                      )}

                      {/* Selected Week / Active Indicator */}
                      {(isCurrentSelected || (isCurrentWeek && !selectedWeek)) && (
                        <rect
                          x="0"
                          y={chartHeight - totalH - 4}
                          width={colWidth}
                          height="3"
                          fill="var(--lime)"
                          rx="1.5"
                        />
                      )}
                    </g>
                  )}

                  {/* Week Date Label */}
                  <text
                    x={colWidth / 2}
                    y={chartHeight + 20}
                    textAnchor="middle"
                    fill={isCurrentHovered || isCurrentSelected ? 'var(--ink)' : 'var(--ink-3)'}
                    fontSize="11"
                    fontWeight={isCurrentSelected || isCurrentWeek ? '700' : '500'}
                    className="tabular"
                  >
                    {w.label}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Today vertical marker line */}
          <g transform={`translate(${startX - colGap / 2}, ${topPad})`}>
            <line
              x1="0"
              y1="0"
              x2="0"
              y2={chartHeight}
              stroke="var(--ink-3)"
              strokeDasharray="3 3"
              strokeWidth="1.5"
              opacity="0.6"
            />
            <rect
              x="-20"
              y="-20"
              width="40"
              height="16"
              rx="8"
              fill="var(--graphite)"
            />
            <text
              x="0"
              y="-9"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="9"
              fontWeight="700"
              letterSpacing="0.04em"
            >
              TODAY
            </text>
          </g>
        </svg>
        </div>
      </div>

      {/* Floating Cursor Spring Tooltip Card */}
      {tooltipVisible && hoveredWeek && (
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.94 }}
          transition={spring.snappy}
          className="calendar-floating-tooltip"
          style={{
            x: springX,
            y: springY
          }}
        >
          {hoveredWeek === 'past' ? (
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: '#94A3B8' }}>
                Missed notice deadlines
              </div>
              <div className="tabular tabular-nums" style={{ fontSize: 18, fontWeight: 800, color: '#FFFFFF', margin: '3px 0' }}>
                {format(calendarData.missedTotal)}
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255, 255, 255, 0.7)', lineHeight: 1.4 }}>
                {calendarData.missedContracts.length} contract(s) past notice
              </div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: 'rgba(255, 255, 255, 0.65)' }}>
                Week {hoveredWeek.weekNum} ({hoveredWeek.label} &ndash; {formatDayMonth(hoveredWeek.endDate)})
              </div>
              <div className="tabular tabular-nums" style={{ fontSize: 18, fontWeight: 800, color: '#FFFFFF', margin: '3px 0' }}>
                {format(hoveredWeek.total)}
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255, 255, 255, 0.75)', lineHeight: 1.4 }}>
                {hoveredWeek.contracts.length > 0
                  ? `${hoveredWeek.contracts.length} contract(s): ${hoveredWeek.contracts.map(c => c.vendor_name).slice(0, 2).join(', ')}${hoveredWeek.contracts.length > 2 ? ` +${hoveredWeek.contracts.length - 2} more` : ''}`
                  : 'No decisions due this week'}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Hidden Accessible Table for Screen Readers */}
      <table className="sr-only">
        <caption>Decision calendar annual spend by notice deadline for next 17 weeks</caption>
        <thead>
          <tr>
            <th>Week</th>
            <th>Date Range</th>
            <th>Critical</th>
            <th>Action Window</th>
            <th>Safe</th>
            <th>Total Value</th>
          </tr>
        </thead>
        <tbody>
          {calendarData.weeks.map(w => (
            <tr key={`sr-${w.weekNum}`}>
              <td>Week {w.weekNum}</td>
              <td>{w.label} to {formatDayMonth(w.endDate)}</td>
              <td>${w.criticalSum}</td>
              <td>${w.actionSum}</td>
              <td>${w.safeSum}</td>
              <td>${w.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
