# Vesper

**Contract Deadline & Renewal Intelligence Platform**

Vesper is a fast, minimal operations dashboard built for finance, procurement, and operations teams to track vendor & SaaS contract notice deadlines, prevent unwanted auto-renewals, and quantify capital saved.

---

## Key Features

- **Operations Radar:** Real-time *Spend at Risk* hero telemetry (`30d` / `60d` / `90d` windows), monthly recurring spend, critical deadline alerts, and category spend breakdown.
- **Decision Calendar:** 17-week interactive notice-deadline bar chart with week-level filtering and one-click **Spend at Risk CSV** export.
- **Contracts Ledger & Drawer:** Full searchable/filterable contract registry (*All Contracts* & *By Owner* views), client-side document attachments (PDF/image $\le$ 2MB), duplicate vendor detection, and chronological resolution history.
- **Automated Cadence Reminders:** `60d / 30d / 14d / 7d / 1d` milestone stepper with pre-filled operational notice email drafts and `.ics` calendar export.
- **Savings Audit Trail:** Cumulative savings trajectory chart and decision log tracking *Cancelled*, *Renegotiated*, *Renewed*, and *Reviewed* interventions.
- **Multi-Currency Support:** Live conversion across 13 global currencies (`USD`, `PKR`, `INR`, `DOP`, `EUR`, `GBP`, `AED`, `SAR`, `CAD`, `AUD`, `JPY`, `BRL`, `CNY`).
- **Company Onboarding & Team Governance:** 3-step workspace setup wizard, role-based access preview (`Admin`, `Manager`, `Finance`, `HR`, `Viewer`), and unsaved-changes exit protection.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4
- **Motion & Tactile UX:** Framer Motion, GSAP, Lenis, Web Audio API micro-sound synthesizer
- **Testing:** Vitest (45 unit tests across calculation, calendar, CSV, date, and validation engines)
- **Deployment:** Vercel-ready (`vercel.json` SPA routing + immutable asset caching)

---

## Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run unit tests
npm test

# Build for production
npm run build
```
