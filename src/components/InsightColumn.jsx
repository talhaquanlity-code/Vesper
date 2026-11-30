import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useRadar } from '../store/radarContext.jsx';
import { prefersReducedMotion } from '../lib/motion/tokens.js';

export function InsightColumn() {
  const { filteredContracts } = useRadar();
  const barsRef = useRef(null);
  const isReduced = prefersReducedMotion();

  // Active contracts
  const activeContracts = filteredContracts.filter(c => c.status === 'Active');

  // Where the money sits (by category)
  const categoryMap = {};
  activeContracts.forEach(c => {
    const cat = c.category || 'Other';
    categoryMap[cat] = (categoryMap[cat] || 0) + (c.annualized_value || 0);
  });

  const categories = Object.entries(categoryMap)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);

  const maxCatAmount = Math.max(...categories.map(c => c.amount), 1);

  // GSAP scaleX entrance animation for bars (staggered 60ms, expo.out)
  useEffect(() => {
    if (isReduced || !barsRef.current) return;

    const barEls = barsRef.current.querySelectorAll('.category-bar-fill');
    if (!barEls.length) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        barEls,
        { scaleX: 0, transformOrigin: 'left' },
        {
          scaleX: 1,
          duration: 0.65,
          ease: 'expo.out',
          stagger: 0.06
        }
      );
    });

    return () => ctx.revert();
  }, [categories.length, isReduced]);

  return (
    <div ref={barsRef} className="vesper-insight-card">
      <div className="insight-header">
        <h2 className="title-subcard" style={{ margin: 0, color: 'var(--ink)' }}>Where the money sits</h2>
        <p className="small-text" style={{ margin: '2px 0 0 0', color: 'var(--ink-3)' }}>
          Annual recurring spend by category
        </p>
      </div>

      {categories.length === 0 ? (
        <div className="insight-empty">
          No category spend recorded.
        </div>
      ) : (
        <div className="insight-categories-list">
          {categories.slice(0, 5).map((cat, idx) => {
            const ratio = Math.max(0.04, cat.amount / maxCatAmount);
            const isTop = idx === 0;
            // Descending opacities for ink bars
            const opacities = [1, 0.75, 0.55, 0.40, 0.25];
            const opacity = opacities[idx] || 0.20;

            return (
              <div key={cat.name} className="category-item-row">
                <div className="category-row-meta">
                  <span className="category-name-label">{cat.name}</span>
                  <span className="category-amount-val tabular">
                    ${Math.round(cat.amount).toLocaleString()}
                  </span>
                </div>

                {/* Horizontal bar track on --surface-3 */}
                <div className="category-bar-track">
                  <div
                    className="category-bar-fill"
                    style={{
                      width: `${(ratio * 100).toFixed(1)}%`,
                      backgroundColor: isTop ? 'var(--lime)' : 'var(--ink)',
                      opacity: isTop ? 1 : opacity
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
