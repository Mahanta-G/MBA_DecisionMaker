# CAT Helper

### MBA admission intelligence — no black boxes, no paid rankings

[![Live website](https://img.shields.io/badge/Live%20website-cat--helper.kaitoo.workers.dev-0c6b63?style=for-the-badge&logo=cloudflare&logoColor=white)](https://cat-helper.kaitoo.workers.dev)

**Try it live → [cat-helper.kaitoo.workers.dev](https://cat-helper.kaitoo.workers.dev)**

A profile-first analytics app for Indian MBA aspirants — predict B-school calls, understand the exact composite-score math, compare programmes side by side, and prepare for GD/PI with a community-built interview archive.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38BDF8?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-powered-3ECF8E?logo=supabase&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)

---

## Why this exists

Most MBA predictors stop at a single percentage. CAT Helper separates the admission journey into the parts that actually decide the outcome:

1. **Sectional and academic eligibility**
2. **PI call cutoff**
3. **Final composite score**
4. **GD/PI performance needed to convert**
5. **Waitlist and cutoff-movement context**

Every prediction exposes the weights, slabs, diversity points, and cutoff year behind it. No black boxes, no paid rankings.

---

## Explore the live app

| Page | What it's for |
| --- | --- |
| [Calculator & profile](https://cat-helper.kaitoo.workers.dev/) | Enter your profile and browse your top 10 colleges in mobile-friendly result cards with a summary editor |
| [Dashboard](https://cat-helper.kaitoo.workers.dev/home) | Your top 10 possible colleges for the active mode, with required GD/PI or target CAT score, difficulty meter, placement, and stipend trends |
| [College Predictor](https://cat-helper.kaitoo.workers.dev/college-prediction) | Collapsible search and filters, sortable columns, and detailed breakdowns across every covered B-school |
| [CAT 2026 Insights](https://cat-helper.kaitoo.workers.dev/insights) | Key weight and stage changes for the 2026 cycle across top B-schools |
| [Compare Colleges](https://cat-helper.kaitoo.workers.dev/college-comparison) | Placement and stipend trends, ROI views, charts, and side-by-side tables |
| [Prep Guide](https://cat-helper.kaitoo.workers.dev/prep-helper) | The upcoming structured CAT + GD/PI preparation walkthrough |
| [Community](https://cat-helper.kaitoo.workers.dev/info-board) | Methodology, announcements, college data submissions, and notes for aspirants |
| [Supporters](https://cat-helper.kaitoo.workers.dev/ranking-board) | Top 10 and full rankings for donations, contributors, and community messages |
| [Sign in](https://cat-helper.kaitoo.workers.dev/login) | Continue with Google, email/password, or keep using the app as a guest |
| [About & Chai Fund](https://cat-helper.kaitoo.workers.dev/about#donate) | The story behind CAT Helper, UPI payment options, and the donation form |

---

## Features

### Profile-first prediction
- **Two prediction modes:**
  - **Have Given CAT** — evaluate an existing percentile/scaled score for calls and conversion.
  - **Planning to Take CAT** — solve backward for the CAT percentile or scaled score needed for a call, using your non-CAT profile.
- CAT percentile / marks, sectionals, academics, work experience, category, gender, stream, and diversity inputs.
- Ranked institute list with **call chance**, **eligibility**, **PI score vs cutoff**, **required GD/PI**, **difficulty**, fees, and placement data.
- Expand any prediction to inspect the full weighted breakdown.
- **Change my details** summary card: edit scores inline with live debounced recalculation, without losing the results list.

### Prediction explorer
- Collapsible search and filter panel (collapsed by default, with mode and active-filter summary) covering search suggestions plus target band (planning mode) or eligibility and chance (score mode).
- Click anywhere on a row to open its breakdown; the expanded row stays pinned under the table header while you scroll, and the section/academic minimums appear alongside the key cutoffs.
- Sort any visible column ascending or descending.
- Customisable table columns — Institute stays pinned, and at least one data column remains visible.
- Compact breakdown cards with latest cutoff year and GD/PI target.

### College comparison
- Highlighted **Comparison tools** panel with a question-mark **how-to guide** popup explaining Overview, Placement & stipend, Custom compare, column pinning, and contributions.
- Complete all-college table at the top of Overview: college names as rows, attributes as columns, with multi-year figures grouped into one cell.
- One shuffleable sample comparison set kept below the complete table.
- Four-year placement and stipend trends.
- Multi-college, multi-attribute table view with colleges as rows and attributes as columns (sticky college column on mobile).
- Add as many colleges as you like using the **search bar or dropdown** (whichever you prefer); three or more automatically use the comparison table, and the Attributes filter popup lets you show all or only selected attributes.
- Placement charts prompt you to add another comparison panel when more than four colleges are selected.
- Chart guardrails:
  - Multi-college charts compare one metric at a time.
  - Single-institute charts can combine multiple normalised metrics.
  - Intake-diversity pie remains single-institute only.
- ROI, intake, diversity, cutoff, and difficulty views.

### Accounts & convenience
- Google OAuth and email/password sign-in.
- Guest mode with profiles saved locally on the device.
- Signed-in profile sync across sessions and devices.
- Full light/dark mode available to everyone, even before signing in.
- Responsive layout for phones, tablets, and desktop.
- A friendly animated fallback page for slow connections or server hiccups.

### Community
- **Information board** with methodology notes, announcements, and collapsible signed-in forms so contributors choose between sharing a note or sharing college data. College submissions cover corrections, missing details, or adding a new college via the **Other College** option at the top of the institute dropdown (partial data is fine). Contribution links open the college-details form directly; logged-out visitors sign in first and return straight to it, and a question-mark guide inside the form explains both editing a listed college and adding a new one.
- **Ranking board** with Top 10 and full donation, contribution, and community-message rankings.
- **Community milestones** at 100 / 1,000 / 10,000 / 100,000 / 200,000 registered users, plus footer stats for visits, unique visitors, members, and predictor runs.
- **Preparation helper** currently shows an animated under-construction page while the structured CAT + interview prep walkthrough is being assembled.

### Chai fund
- The hosted app stays free and ad-free. If it helped you, you can support hosting, upkeep, and the occasional chai break from the **About** page using any UPI app or the payment QR.
- Donations and messages are reviewed before appearing on the public Supporters board.

---

## How the prediction engine works

At a high level, the prediction engine:

1. Normalises CAT inputs and checks sectional/academic eligibility.
2. Resolves the latest category-specific PI and CS cutoffs.
3. Computes weighted pre-PI and final-composite scores from institute weightages and academic slabs.
4. Adds applicable diversity points.
5. Calculates the GD/PI percentage and composite points needed to reach the final cutoff.
6. Classifies difficulty and estimates waitlist/borderline context from historical cutoff movement.

The engine is deliberately transparent: every component, weight, contribution, and cutoff year is returned with the prediction and shown in the breakdown UI.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack, Cache Components) |
| UI | React 19, Tailwind CSS 4 |
| Backend / auth / data | Supabase |
| Charts | Custom SVG components (no chart library) |
| Language | TypeScript + modern JavaScript |
| Hosting | Cloudflare Workers via OpenNext, auto-deployed from `main` |
| Tooling | ESLint, TypeScript compiler |

---

## Privacy notes

- Guest profiles are stored only on the device in `localStorage`.
- Signed-in profiles are stored in the private Supabase project; email and full name are kept in sync from Google or email sign-up.
- Community messages and data submissions require a signed-in account.
- Donation records are hidden from the public board until reviewed and verified.
- No ads, no data selling, and no third-party analytics package.

---

## About this repository

CAT Helper is a live hosted app. The Supabase database, credentials, and dataset are private and are not included here, so this repository is shared for transparency and collaboration rather than as a self-hosting kit. Local setup, environment-variable, and deployment instructions are intentionally omitted.

---

## Contributing

Contributions are welcome — especially:

- Verified cutoff, placement, fee, and intake data with a public source.
- Institute weightage, academic slab, and diversity rule corrections.
- Interview prompts with context and year.
- Prediction-engine edge cases and tests.
- Accessibility, responsive UI, and documentation improvements.

You can also send corrections and notes directly through the [Community board](https://cat-helper.kaitoo.workers.dev/info-board). For code or data fixes, open an issue or pull request and keep data claims traceable — include the source and year with every cutoff or placement correction.

---

## Disclaimer

CAT Helper / MBA DecisionMaker is an independent project. It is not affiliated with IIMs, CAT conducting bodies, or any B-school. Predictions and cutoff-based estimates are decision-support tools, not admission guarantees. Always verify figures against official institute sources.

---

Built with care for CAT aspirants who want clarity before confidence.
