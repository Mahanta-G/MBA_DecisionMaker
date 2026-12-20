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
- **Two prediction modes:**
  - **Have Given CAT** — evaluate an existing percentile/scaled score for calls and conversion.
  - **Planning to Take CAT** — solve backward for the CAT percentile or scaled score needed for a call, using your non-CAT profile.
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
- Currently an animated **Under Construction** page while the structured CAT + interview prep walkthrough is being assembled.

### Ranking board
- Dedicated `/ranking-board` with Top 10 and full rankings for donations and crowdsourcing contributions.
- Displays donor/contributor names, amounts or data-point counts, messages, and public community notes.

### Information board
- Methodology overview and community announcement banner.
- Community message submission for signed-in users (backed by `community_messages`).
- Community data submission for signed-in users, including an **Other College** option, autofilled read-only username, optional display name, and partial-data guidance.
- Links out to the separate Ranking Board for leaderboards.

### Community milestone tracker
- Live registered-user progress across **100 / 1,000 / 10,000 / 100,000 / 200,000** user milestones.
- Floating bottom-right tracker widget with unlock roadmap and poll explanations.
- Footer badges for total visits, unique visits, total users, and predictor runs.
- Runs through Supabase RPCs `increment_site_traffic`, `increment_predictor_usage`, and `get_site_stats` with session-storage visit guarding and safe zero fallbacks.

### Accounts and data
- Supabase email/password authentication.
- Google OAuth sign-in / sign-up (enable the Google provider and allow `/auth/callback` in Supabase to activate it).
- New Google users without saved profile details are sent to the profile form; returning users with saved details go to `/home`.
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
| `/college-comparison` | Random sets, ROI comparisons (up to 4 side-by-side), custom charts and tables |
| `/prep-helper` | Animated under-construction page for the upcoming prep kit |
| `/info-board` | Methodology, announcements, signed-in data and message submission |
| `/ranking-board` | Top 10 and full donation, contribution, and community message rankings |
| `/login` | Supabase authentication |
| `/auth/callback` | OAuth callback for Google sign-in / sign-up |
| `/about` | Mission, methodology notes, UPI QR and phone payment options, donation form |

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
SUPABASE_SERVICE_ROLE_KEY=your-server-only-secret-key
```

`NEXT_PUBLIC_SUPABASE_ANON_KEY` is also supported as a fallback for older Supabase projects, and `SUPABASE_SECRET_KEY` is supported as an alias for the server-only key.

The service-role/secret key is only used by Next.js API routes for rate-limited analytics and donation writes. Never prefix it with `NEXT_PUBLIC_`, and never commit real project keys or service-role secrets to git.

### Google sign-in setup

1. In the Supabase dashboard, open **Authentication → Providers → Google**, enable it, and add your Google OAuth client ID and secret.
2. In Google Cloud Console, add this authorized redirect URI to your OAuth client:
   `https://<your-project-ref>.supabase.co/auth/v1/callback`
3. In Supabase **Authentication → URL Configuration**, add the app callback URLs:
   - `http://localhost:3000/auth/callback`
   - `https://your-production-domain/auth/callback`
4. Keep `/auth/callback` reachable on the deployed domain; the route exchanges the OAuth code, checks `user_profiles`, and redirects new users to the profile form or returning users to `/home`.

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

### Deploy to Cloudflare Workers

This repo is configured for Cloudflare Workers via OpenNext (`@opennextjs/cloudflare`) and auto-deploys from GitHub through Cloudflare Workers Builds.

Workers Builds settings:

- **Production branch:** `main`
- **Build command:** `npx @opennextjs/cloudflare build`
- **Deploy command:** `npx @opennextjs/cloudflare deploy`
- **Preview command:** `npx @opennextjs/cloudflare upload`

Cloudflare dashboard environment variables:

- **Build variables and secrets** (`Settings → Build`):
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- **Runtime secrets** (`Settings → Variables and Secrets`):
  - `SUPABASE_SERVICE_ROLE_KEY` (mark as secret)

Local Workers preview:

```bash
npm run preview
```

Local preview reads `.env.local`; `.dev.vars` only sets `NEXTJS_ENV=development`.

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
| `user_profiles` | Signed-in student profiles (username, email, full name, scores) |
| `donations` | Public donation leaderboard and About-page donation records |
| `community_submissions` | Community-contributed B-school data |
| `community_messages` | Public community messages submitted by signed-in users |
| `site_stats` | Visit, unique-visitor, registered-user, and predictor-run counters backing the stats RPCs |
| `site_visitors` | Opaque browser tokens used to count unique visits |

> Database tables, Row Level Security policies, and RPC functions are already configured in the Supabase project.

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
- The selected prediction mode is stored under `cat_helper_prediction_mode`.
- Signed-in profiles are stored in Supabase `user_profiles`.
- What-If values are simulated in memory and are **not** persisted until explicitly applied.
- Community messages and data submissions require a signed-in account.
- Donation records are inserted with `show_on_website = false` until reviewed and verified.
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
