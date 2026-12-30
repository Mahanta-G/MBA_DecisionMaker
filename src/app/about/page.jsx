import Link from "next/link";
import { PageHeader, Card, StatusPill } from "@/components/ui";
import DonationSection from "@/components/DonationSection";
import AboutAccountCard from "@/components/AboutAccountCard";
import {
  ChartIcon,
  CompassIcon,
  SlidersIcon,
} from "@/components/icons";

export const metadata = {
  title: "About",
  description:
    "Why Gaurab built CAT Helper: a free, private place for CAT aspirants to check call chances, compare colleges, and build a community-run college database together.",
};

const PRINCIPLES = [
  {
    Icon: ChartIcon,
    title: "Free for everyone",
    copy: "Call prediction, college comparisons, preparation and interview help — all in one place, free and without paywalls, so aspirants can keep more of their hard-earned money.",
  },
  {
    Icon: SlidersIcon,
    title: "Your data stays yours",
    copy: "No ads and no selling your details. Your profile is only used to make the tools work for you — nothing else.",
  },
  {
    Icon: CompassIcon,
    title: "Better together",
    copy: "A community-run college database that grows with every verified submission and correction. With enough aspirants helping, we can make this one of the best free CAT helpers — with nearly 100% accurate estimates and far more complete data than any single person could manage alone.",
  },
];

export default function About() {
  return (
    <main className="min-h-screen pb-16">
      <PageHeader
        title="Built by an aspirant, for aspirants"
        description="CAT Helper is a free, independent project by Gaurab — one place to check your chances, compare colleges, prepare, and help build a college database that belongs to the community."
      />

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <section className="grid gap-4 lg:grid-cols-[1.25fr_.75fr]">
          <Card className="p-6 sm:p-8">
            <h2 className="max-w-2xl text-2xl font-black tracking-[-0.03em] text-slate-950 sm:text-3xl">
              Why I built CAT Helper
            </h2>
            <div className="mt-5 space-y-4 text-sm leading-7 text-slate-600">
              <p>
                Hi, I&apos;m Gaurab, a two-time 94+ percentiler in CAT over the last two
                years. That experience taught me something important: clearing the exam
                is only the first step.
              </p>
              <p>
                The admission process is very different from the exam itself. Your school
                and college marks, work experience, category, and other profile details
                can change your chances completely. Even a very high percentile does not
                guarantee a call or a seat. And before you even get there, CAT and the
                admission journey already ask so much from aspirants — exam fees,
                coaching, mock tests, GD/PI and interview preparation, and travel for
                interviews. Many online CAT helpers that are genuinely helpful also keep
                their best tools behind paywalls.
              </p>
              <p>
                I wanted to build something free and honest instead. So I built CAT
                Helper: a simple calculator to see where you stand and what you need to
                improve, a way to compare colleges, and a place to prepare for GD/PI. Big
                coaching centres have teams and more resources behind their tools. I
                built this completely on my own using RTI data from previous years, so it
                may not be 100% accurate yet and there may be some discrepancies. Please
                use it as a guide to plan your preparation. And if the predictor says you
                are short by some points for an institution, do not take that as a no
                directly — it is a predictor, not a final decision. Take it as how much
                tougher it may be and how much more hard work it could take.
              </p>
              <p>
                But this is not meant to stay a one-person project. I hope that with
                verified data, corrections, and interview experiences shared by the
                community, CAT Helper keeps improving until it becomes one of the best
                CAT helpers with near-100% accuracy — a free place that helps with
                preparation, mocks, interviews, and college decisions alike.
              </p>
              <p>
                I cannot remove the CAT form fee or the cost of travelling to interviews,
                but if this can cut down what we spend on coaching centres, paid CAT
                helpers, mock tests, and interview prep — and save us aspirants some of
                our hard-earned money — it will be worth it. And if you are an aspirant
                too, you can help by sharing what you know, pointing out mistakes, and
                making the path a little fairer for the next batch.
              </p>
            </div>
          </Card>

          <Card className="surface-dark relative flex flex-col overflow-hidden p-6 sm:p-8">
            <div className="relative flex flex-1 flex-col">
              <blockquote className="text-2xl font-black leading-9 tracking-[-0.03em]">
                “Clarity before confidence. Evidence before ambition.”
              </blockquote>
              <p className="mt-5 text-sm leading-6 text-slate-300">
                No ads. No selling your data. No paid rankings. Just one honest, free
                place built by an aspirant, for aspirants.
              </p>
              <p className="mt-4 text-xs leading-5 text-slate-400">
                Most of our data comes from this blog, which publishes admission
                statistics obtained through RTI —{" "}
                <a
                  href="https://www.rgcareerconsultants.com/2022/05/admission-statistic-links-across-blog.html?m=1"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Source: admission statistics blog (opens in a new tab)"
                  className="font-bold text-rose-200 underline underline-offset-4 transition hover:text-white"
                >
                  Source
                </a>
                .
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <StatusPill tone="emerald">Independent project</StatusPill>
                <StatusPill tone="sky">Private by default</StatusPill>
              </div>
              <div className="mt-auto pt-8">
                <div className="flex items-center gap-3 border-t border-white/10 pt-5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-sm font-black text-white">
                    G
                  </span>
                  <div>
                    <p className="text-xs font-bold text-white">
                      Gaurab Mahanta (Kaito)
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Builder of CAT Helper
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {PRINCIPLES.map(({ Icon, title, copy }) => (
            <Card key={title} className="p-5">
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-indigo-100 bg-indigo-50 text-[color:var(--ring)]">
                <Icon className="h-4 w-4" />
              </span>
              <h3 className="mt-4 text-base font-bold text-slate-950">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{copy}</p>
            </Card>
          ))}
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Card className="p-6">
            <h2 className="text-xl font-black tracking-[-0.02em] text-slate-950">
              Your data, your choice
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Your details should stay private — forever. This site does not run ads or
              sell your information to anyone, so you do not have to worry about spam
              calls or your profile being passed around.
            </p>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              If CAT Helper ever partners with someone or changes how data is handled,
              you will see a clear pop-up first. You can accept or reject it yourself.
              Nothing is shared unless you choose to share it.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <StatusPill tone="emerald">No ads</StatusPill>
              <StatusPill tone="indigo">No data selling</StatusPill>
              <StatusPill tone="amber">You choose, always</StatusPill>
            </div>
          </Card>

          <AboutAccountCard />
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Card className="p-6">
            <h2 className="text-xl font-black tracking-[-0.02em] text-slate-950">
              One place for the whole journey
            </h2>
            <div className="mt-3 space-y-3 text-sm leading-7 text-slate-600">
              <p>
                CAT Helper aims to bring together an easy calculator, a call predictor, a
                free preparation guide using the best resources already online, and
                simple college comparisons — all in one free website.
              </p>
              <p>
                The community database is the part I am most excited about. As more
                aspirants share verified college details, cutoffs, fees, placements, and
                interview experiences, the estimates can become more accurate over time.
              </p>
              <p>
                This is meant to be an ecosystem built and looked after by aspirants —
                not a money-first business or a website that profits from selling your
                details. And it is not only a predictor: the preparation guide and
                college comparison tools are meant to grow alongside it.
              </p>
              <p>
                If I find likeminded people who want to build with me, I would love to
                create helpers for more exams too. The bigger dream is a safe home for
                peers from different exams and backgrounds — one single place where they
                can connect with their community, get help with their exams and
                preparation, and find what they need without needing to pay for anything.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <StatusPill tone="indigo">Calculator + predictor</StatusPill>
              <StatusPill tone="emerald">Free prep guide</StatusPill>
              <StatusPill tone="sky">College comparisons</StatusPill>
              <StatusPill tone="amber">Community database</StatusPill>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/info-board" className="btn-primary">
                Share college details or a correction
              </Link>
              <Link href="/college-comparison" className="btn-secondary">
                Compare colleges
              </Link>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-xl font-black tracking-[-0.02em] text-slate-950">
              How the estimate works
            </h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
              <li className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                We first check basic eligibility using the published category, academic,
                and sectional requirements.
              </li>
              <li className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                Where colleges publish weights for past marks, work experience, CAT
                score, and other factors, we use those weights to estimate your position.
              </li>
              <li className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                Where a final cutoff is available, we work backwards to estimate the
                GD/PI performance that may be needed.
              </li>
              <li className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                This is still a basic calculation and may not cover every rule or every
                college. Always check the official admission policy before making a
                decision.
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
