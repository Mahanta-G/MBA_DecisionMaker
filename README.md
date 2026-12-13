# MBA DecisionMaker

### CAT Helper · MBA admission intelligence

A profile-first analytics app for Indian MBA aspirants — predict B-school calls, understand the exact composite-score math, compare programmes side by side, and prepare for GD/PI with a community-built interview archive.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38BDF8?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-powered-3ECF8E?logo=supabase&logoColor=white)

---

## Why this exists

Most MBA predictors stop at a single percentage. MBA DecisionMaker separates the admission journey into the parts that actually decide the outcome:

1. **Sectional and academic eligibility**
2. **PI call cutoff**
3. **Final composite score**
4. **GD/PI performance needed to convert**
5. **Waitlist and cutoff-movement context**

Every prediction exposes the weights, slabs, diversity points, and cutoff year behind it. No black boxes, no paid rankings.

---

## Features

### Profile-first prediction
- CAT percentile / marks, sectionals, academics, work experience, category, gender, stream, and diversity inputs.
- Ranked institute list with **call chance**, **eligibility**, **PI score vs cutoff**, **required GD/PI**, **difficulty**, fees, and placement data.
- Expand any prediction to inspect the full weighted breakdown.
- **What-if simulator** to test score changes without touching the saved profile. Apply the simulation only when ready.

### Prediction explorer
- Search and filter by tier, location, eligibility, and chance.
- Sort any visible column ascending or descending.
- Customisable table columns — Institute stays pinned, and at least one data column remains visible.
- Compact breakdown cards with latest cutoff year and GD/PI target.

### College comparison
- Ready-made random comparison sets.
- Four-year placement and stipend trends.
- Multi-college, multi-attribute table view.
- Chart guardrails:
  - Multi-college charts compare one metric at a time.
  - Single-institute charts can combine multiple normalised metrics.
  - Intake-diversity pie remains single-institute only.
- ROI, intake, diversity, cutoff, and difficulty views.

### Preparation helper
- GD/PI, sectional, resume, and current-affairs checklist.
- Checklist state is saved locally in the browser.
- Filterable community interview-question archive by institute and domain.

### Information board
- Methodology overview.
- Public donation and contribution leaderboards.
- Full rankings and community-submitted B-school data.
- Submission form for fees, intake, placements, stipends, cutoffs, weightage notes, interview prompts, and sources.

### Accounts and data
- Supabase email/password authentication.
- Signed-in profile sync across sessions.
- Guest profile persistence in `localStorage`.
- Graceful empty/error states when Supabase is not configured.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, Tailwind CSS 4 |
| Backend / auth / data | Supabase (`@supabase/ssr`, `@supabase/supabase-js`) |
| Charts | Custom SVG components (no chart library) |
| Language | TypeScript + modern JavaScript |
| Tooling | ESLint, TypeScript compiler |

---

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Profile entry, prediction table, What-If panel |
| `/home` | Dashboard with programme cards and expanded analytics |
| `/college-prediction` | Searchable, sortable prediction explorer |
| `/college-comparison` | Random sets, custom charts, multi-attribute table |
| `/prep-helper` | Preparation checklist and interview archive |
| `/info-board` | Methodology, rankings, leaderboards, data submission |
| `/login` | Supabase authentication |
| `/about` | Mission and methodology notes |

---

## Getting started

### Prerequisites

- Node.js 20+
- npm
- A Supabase project (optional for UI-only development; prediction data will be empty)

### Install

```bash
git clone https://github.com/Mahanta-G/MBA_DecisionMaker.git
cd MBA_DecisionMaker
npm install
```

### Environment variables

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

`NEXT_PUBLIC_SUPABASE_ANON_KEY` is also supported as a fallback for older Supabase projects.

> `.env.local` is git-ignored. Never commit real project keys or service-role secrets.

### Run locally

```bash
npm run dev
```

Open **http://localhost:3000**.

### Production build

```bash
npm run build
npm run start
```

---

## Supabase data model

The app reads and writes these tables:

| Table | Used for |
| --- | --- |
| `institutes` | Institute master data, fees, placements, stipends, intake, tier, location |
| `academic_slabs` | Academic weightage slabs |
| `pi_weightage` | Pre-PI component weights |
| `cs_weightage` | Final composite component weights |
| `diversity_points` | Diversity bonus rules |
| `sectional_cutoffs` | Current category-wise sectional and academic thresholds |
| `pi_cutoffs` | Historical PI call cutoffs by institute, category, and year |
| `cs_cutoffs` | Historical final composite cutoffs |
| `interview_questions` | Community GD/PI question archive |
| `user_profiles` | Signed-in student profiles |
| `donations` | Public donation leaderboard |
| `community_submissions` | Community-contributed B-school data |

Configure Row Level Security appropriately for your deployment:

- `user_profiles` should be limited to the owning user.
- Public leaderboard/archive tables need read policies if they are meant to be visible to guests.
- Community submissions should be moderated and validated before being promoted into canonical tables.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |

Before opening a pull request:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## Project structure

```text
src/
├── app/                    # Next.js routes and pages
│   ├── college-comparison/
│   ├── college-prediction/
│   ├── prep-helper/
│   ├── info-board/
│   ├── login/
│   ├── home/
│   └── about/
├── components/             # UI primitives, charts, breakdowns
│   └── comparison/
├── hooks/                  # Data loading, profile, What-If state
└── utils/                  # Prediction engine, comparison helpers, formatting
utils/
└── supabase/               # Server and middleware Supabase clients
```

---

## How the prediction engine works

At a high level, `src/utils/predictorEngine.js`:

1. Normalises CAT inputs and checks sectional/academic eligibility.
2. Resolves the latest category-specific PI and CS cutoffs.
3. Computes weighted pre-PI and final-composite scores from institute weightages and academic slabs.
4. Adds applicable diversity points.
5. Calculates the GD/PI percentage and composite points needed to reach the final cutoff.
6. Classifies difficulty and estimates waitlist/borderline context from historical cutoff movement.

The engine is deliberately transparent: every component, weight, contribution, and cutoff year is returned with the prediction and shown in the breakdown UI.

---

## Privacy notes

- Guest profiles are stored only in `localStorage` under `cat_helper_guest_profile`.
- Signed-in profiles are stored in Supabase `user_profiles`.
- What-If values are simulated in memory and are **not** persisted until explicitly applied.
- The preparation checklist is stored locally under `cat_helper_prep_checklist`.
- No third-party analytics package is included in this repository.

---

## Contributing

Contributions are welcome — especially:

- Verified cutoff, placement, fee, and intake data with a public source.
- Institute weightage, academic slab, and diversity rule corrections.
- Interview prompts with context and year.
- Prediction-engine edge cases and tests.
- Accessibility, responsive UI, and documentation improvements.

Please keep data claims traceable. Include the source and year with every cutoff or placement correction.

---

## Disclaimer

MBA DecisionMaker / CAT Helper is an independent project. It is not affiliated with IIMs, CAT conducting bodies, or any B-school. Predictions and cutoff-based estimates are decision-support tools, not admission guarantees. Always verify figures against official institute sources.

---

Built with care for CAT aspirants who want clarity before confidence.
