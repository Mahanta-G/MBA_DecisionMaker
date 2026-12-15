import Link from "next/link";
import { PageHeader, Card, StatusPill } from "@/components/ui";
import DonationSection from "@/components/DonationSection";

export const metadata = {
  title: "About",
  description:
    "The mission, methodology, and contact route behind CAT Helper's MBA admission analytics.",
};

export default function About() {
  return (
    <main className="min-h-screen pb-16">
      <PageHeader
        eyebrow="About CAT Helper"
        title="Built for clarity in MBA admissions"
        description="A transparent, profile-first analytics project for CAT aspirants who want to understand the math behind a call — not just collect a list of colleges."
        actions={
          <>
            <Link href="/info-board" className="btn-secondary">
              Contact & corrections
            </Link>
            <Link href="/" className="btn-primary">
              Run a prediction
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <section className="grid gap-4 lg:grid-cols-[1.25fr_.75fr]">
          <Card className="p-6 sm:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
              The mission
            </p>
            <h2 className="mt-2 max-w-2xl text-2xl font-black tracking-[-0.03em] text-slate-950 sm:text-3xl">
              Make every cutoff, weight, and bonus point explainable.
            </h2>
            <div className="mt-5 space-y-4 text-sm leading-7 text-slate-600">
              <p>
                CAT Helper turns complex RTI cutoffs, academic slabs, diversity points, and
                interview archives into a transparent profile-based experience. It is built
                around an engineering and analytics mindset: document assumptions, expose the
                data, and make every score understandable.
              </p>
              <p>
                The predictor does not pretend that admission is a single formula. It separates
                sectional eligibility, the PI call, the final composite score, and the GD/PI
                performance needed to clear the last hurdle. That separation is the point.
              </p>
            </div>
          </Card>

          <Card className="relative overflow-hidden bg-slate-950 p-6 text-white sm:p-8">
            <div className="hero-grid pointer-events-none absolute inset-0 opacity-20" />
            <div className="relative">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-300">
                Creator motto
              </p>
              <blockquote className="mt-4 text-2xl font-black leading-9 tracking-[-0.03em]">
                “Clarity before confidence. Evidence before ambition.”
              </blockquote>
              <p className="mt-5 text-sm leading-6 text-slate-300">
                CAT Helper was built by an MBA aspirant who wanted one honest surface for
                profile evaluation, B-school analytics, and interview preparation.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <StatusPill tone="emerald">Independent project</StatusPill>
                <StatusPill tone="sky">No paid rankings</StatusPill>
              </div>
            </div>
          </Card>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {[
            [
              "01",
              "Transparent data",
              "Every prediction exposes the institutional weights, academic slabs, diversity rows, and cutoff year used.",
            ],
            [
              "02",
              "Profile first",
              "The same percentile can produce very different outcomes by category, gender, stream, and work experience.",
            ],
            [
              "03",
              "Decision support",
              "A model is a starting point for shortlisting, not a guarantee. Always verify the official admission policy.",
            ],
          ].map(([number, title, copy]) => (
            <Card key={number} className="p-5">
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-indigo-100 bg-indigo-50 text-xs font-black text-indigo-700">
                {number}
              </span>
              <h3 className="mt-4 text-base font-bold text-slate-950">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{copy}</p>
            </Card>
          ))}
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Card className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600">
              Contact / About me
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-950">
              Corrections are part of the product.
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              If you spot an outdated cutoff, a missing weight, an incorrect slab, or a typo in
              an interview prompt, send it through the information board. Verified corrections
              are reviewed before they enter the dataset.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/info-board" className="btn-primary">
                Submit a correction
              </Link>
              <Link href="/college-prediction" className="btn-secondary">
                View methodology in context
              </Link>
            </div>
          </Card>

          <Card className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
              Methodology notes
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-950">What the engine does</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
              <li className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                Uses the latest usable year per category, falling back to GEN when a category
                row is absent.
              </li>
              <li className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                Distinguishes percentile call cutoffs from composite call scores and normalizes
                0–1 institute scales to 0–100.
              </li>
              <li className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                Solves the final composite cutoff backwards into a required GD/PI percentage and
                assigns a five-tier difficulty label.
              </li>
            </ul>
          </Card>
        </section>
        <section>
          <DonationSection />
        </section>
      </div>
    </main>
  );
}
