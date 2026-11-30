# IMPLEMENTATION PLAN: Renewal Radar Premium B2B SaaS Redesign
**Design Direction:** "Quiet Precision" (Linear density + Stripe polish + Vercel contrast + Apple restraint)  
**Target Quality Bar:** $10M-ARR-grade, tactile, dark-first luxury fintech product  
**Engine & Math:** 100% Preserved in pure, unit-tested `/src/lib/engine` (86 tests passing)

---

## 1. Accent Color Decision & Justification
- **Selected Signature Accent:** **Radar Emerald & Electric Lime** (`#10B981` / `#05DF72` base with `#CBF537` / `#D4F83C` focus highlights).
- **Justification:**
  1. *Domain Semantics:* As a drop-dead deadline radar protecting companies from predatory auto-renewals, green signifies "Safe clearance" and active telemetry, aligning naturally with financial health and radar sweep optics.
  2. *Color Contrast & Restraint:* Pairing a deep obsidian/graphite canvas (`#0D0F14`) with a restrained electric radar accent gives the interface the high-contrast confidence of Linear and Vercel without resorting to generic purple gradient blobs.
  3. *Semantic Urgency Clarity:* It leaves the urgent semantic palette (`#F43F5E` Critical Rose and `#F59E0B` Action Amber) visually distinct and uncompromised, guaranteeing that true deadlines command immediate cognitive attention.

---

## 2. Architecture & Tech Stack Audit
1. **Framework:** React 19 + TypeScript + Vite 8 (static output, high-performance compilation).
2. **State Management:** React Context + `useReducer` in `src/store/radarContext.jsx` with deterministic action dispatchers and localStorage persistence.
3. **Data Layer:** Rich, realistic enterprise seed dataset (30+ contracts across SaaS, Leases, Insurance, Vendor Retainers with all 4 urgency tiers).
4. **Pure Engine (`/src/lib/engine`):** UTC-safe date math, Drop-Dead Date computation (`End Date - Notice Days`), urgency tiers, spend-at-risk (30/60/90d), MRR vs annualized normalization, and cumulative savings.
5. **Styling System:** Tailwind CSS with CSS-variable design tokens in `src/styles/tokens.css` (dark-first + pristine light theme), 4px grid, 8/12/16/24 radius scale.
6. **Motion System:**
   - **Lenis:** Page-level smooth scrolling only, synced with GSAP ticker (`autoRaf: false`, `syncTouch: false`).
   - **GSAP + ScrollTrigger:** Number count-ups, SVG chart draw-ins, radar sweeps, timeline progressions.
   - **Framer Motion:** Component lifecycle, layoutId gliding indicators, spring drawers, swipe gestures.
7. **Capacitor Setup:** `@capacitor/core`, `@capacitor/cli`, `@capacitor/haptics`, `@capacitor/status-bar`, `@capacitor/keyboard` configured with dark status bar and safe-area insets.

---

## 3. Comprehensive Component Inventory

### A. Core Shell & Navigation
- `AppShell`: Viewport-constrained chassis (`h-[100dvh] w-screen overflow-hidden flex bg-canvas`) with isolated scroll container.
- `CollapsibleSidebar` (Desktop $\ge 1024$px): Collapsible icon-only mode, gliding active pill via `layoutId="nav-pill"`, workspace switcher, simulated date pill, theme toggle.
- `TopHeader`: Breadcrumb page title, search trigger with `⌘K` hint, "+ Add contract" primary button, notifications bell with live pulsing dot.
- `BottomTabBar` (Mobile $< 768$px): Glassmorphic dock (`backdrop-blur-xl`), safe-area padding, center elevated `+` FAB with haptic feedback.
- `CommandPalette` (`cmdk`): Global fuzzy search for contracts, view switching, and quick resolution triggers.

### B. Primitives & Micro-Interactions (`/components/ui`)
- `Button`: Magnetic hover effect, scale 0.97 press, variant hierarchy (primary lime, secondary surface, ghost, danger).
- `StatusBadge`: Soft tonal wash + 6px solid pulsing dot + semantic label + screen-reader accessible attributes.
- `SpotlightCard`: Follow-cursor radial border illumination on desktop hover.
- `SegmentedControl`: Sliding indicator pill with spring physics.
- `DrawerSheet`: Right-side slide-in drawer on desktop; draggable bottom sheet with grab handle and snap points on mobile.
- `ToastStack`: Floating stacked undo toasts with 10s progress countdown bar.

### C. Screen 1: Radar View (Command Dashboard)
- `HeroExposureCard`: Ambient radial glow, giant tabular rolling "Spend at Risk" numeral, 30/60/90 segmented toggle, subtle radar-sweep graphic, active critical count with pulsing ping dot.
- `MetricCardCluster` (4 Cards):
  1. *Monthly Recurring Spend* ($/mo) with mini sparkline.
  2. *Critical Decisions* count with urgent rose badge.
  3. *Total Saved* cumulative figure with positive delta.
  4. *Already Locked-In Spend* with slate lock indicator.
- `DecisionCalendar`: 17-week exposure chart, urgency-mix color-coded bars, GSAP scroll-triggered draw-in, interactive week filter, rich tooltip card.
- `PriorityLedger`: Dense, tabular geometric sans table, column headers, urgency chips, single-line truncation, circular resolve chevrons, empty state illustration.

### D. Screen 2: Contracts Directory
- `ContractsDirectory`: Search bar, filter popovers (owner, category, tier), saved views, sort controls.
- `FloatingBulkBar`: Spring slide-up action bar when multiple contracts are selected (Bulk Renew, Renegotiate, Cancel, Reassign, Export).
- `ContractMobileCard`: Mobile-optimized stacked card with swipe actions (swipe-right = Resolve, swipe-left = Snooze) and haptic ticks.

### E. Screen 3: Reminders Timeline
- `RemindersView`: Grouped by "Sending this week", "Next 30 days", "Later".
- `CadenceStepper`: 60 / 30 / 14 / 7 / 1 day visual timeline nodes with GSAP progress line animation.

### F. Screen 4: Savings & Decision Log
- `SavingsView`: Total Saved hero metric with Recharts / SVG cumulative area chart.
- `DecisionAuditTrail`: Vertical timeline of historical decisions with before/after cost diffs and green savings delta badges.

### G. Screen 5 & 6: Resolution & Add Contract Flows
- `ContractDrawer`: Live Before vs After cost comparison with animated number tickers, inline renegotiation input, check draw celebration animation, 10s undo toast.
- `AddContractDrawer`: Step-based or single-screen live preview calculating drop-dead date and urgency tier in real time as user types.

---

## 4. Phased Execution Roadmap

- [x] **Phase 0:** Codebase audit, engine verification & tests (86/86 passing), plan creation.
- [ ] **Phase 1:** Design tokens (`tokens.css`), Tailwind theme mapping, and `/lib/motion` architecture.
- [ ] **Phase 2:** Core UI primitives (`/components/ui`) & Capacitor configuration (`capacitor.config.ts`, haptics, status bar).
- [ ] **Phase 3:** App Shell & Navigation (Collapsible sidebar, floating top bar, glass bottom tab bar, Command Palette `cmdk`).
- [ ] **Phase 4:** Radar Command Dashboard (Hero exposure card with radar sweep, 4 metric cards with cursor spotlight, 17-week Decision Calendar, Priority Ledger).
- [ ] **Phase 5:** Contracts Directory & Floating Bulk Action Bar (Desktop table + Mobile cards with swipe actions).
- [ ] **Phase 6:** Contract Resolution Drawer & Add Contract with live computed preview.
- [ ] **Phase 7:** Reminders Timeline & Savings Audit Log.
- [ ] **Phase 8:** Responsive & Mobile/Capacitor verification (390px, 768px, 1024px, 1280px, 1440px), light/dark mode testing.
- [ ] **Phase 9:** Performance, accessibility, and documentation pass.

