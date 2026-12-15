"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/utils/supabaseClient";
import { InlineAlert, PageHeader, StatusPill } from "@/components/ui";
import {
  ContributionLeaderboard,
  DonationLeaderboard,
  LeaderboardCard,
} from "@/components/RankingTables";
import {
  buildContributionRankings,
  buildDonationRankings,
} from "@/utils/rankings";

const DONATION_SELECT =
  "id, donor_name, message, amount, show_on_website, submitted_at";
const CONTRIBUTION_SELECT =
  "user_id, submitter_email, institute_name, notes, source, review_flag, status, extra_details, created_at, updated_at";

function logSupabaseError(label, error) {
  const message = error?.message ?? "Unknown error";
  const code = error?.code ?? "N/A";
  const details = error?.details ?? "N/A";
  console.error(
    `[ranking-board] Failed to load ${label}: ${message} (code: ${code}, details: ${details})`,
    { message: error?.message, code: error?.code, details: error?.details },
  );
}

function formatQueryError(error) {
  const message = error?.message || "Unknown error";
  const meta = [
    error?.code ? `code: ${error.code}` : null,
    error?.details ? `details: ${error.details}` : null,
  ].filter(Boolean);
  return meta.length ? `${message} (${meta.join(" · ")})` : message;
}

export default function RankingBoard() {
  const [donations, setDonations] = useState([]);
  const [donationsLoading, setDonationsLoading] = useState(Boolean(supabase));
  const [donationsError, setDonationsError] = useState(
    supabase ? "" : "Supabase environment variables are not configured.",
  );

  const [submissions, setSubmissions] = useState([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(Boolean(supabase));
  const [submissionsError, setSubmissionsError] = useState(
    supabase ? "" : "Supabase environment variables are not configured.",
  );

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;

    const loadDonations = async () => {
      try {
        const { data, error } = await supabase
          .from("donations")
          .select(DONATION_SELECT)
          .order("amount", { ascending: false });

        if (!mounted) return;

        if (error) {
          logSupabaseError("donations", error);
          setDonations([]);
          setDonationsError(formatQueryError(error));
          return;
        }

        setDonations(Array.isArray(data) ? data : []);
        setDonationsError("");
      } catch (error) {
        if (!mounted) return;
        const normalized = {
          message: error?.message || "Unexpected donations query error.",
          code: error?.code,
          details: error?.details,
        };
        logSupabaseError("donations", normalized);
        setDonations([]);
        setDonationsError(formatQueryError(normalized));
      } finally {
        if (mounted) setDonationsLoading(false);
      }
    };

    void loadDonations();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;

    const loadSubmissions = async () => {
      try {
        const { data, error } = await supabase
          .from("community_submissions")
          .select(CONTRIBUTION_SELECT);

        if (!mounted) return;

        if (error) {
          logSupabaseError("community_submissions", error);
          setSubmissions([]);
          setSubmissionsError(formatQueryError(error));
          return;
        }

        setSubmissions(Array.isArray(data) ? data : []);
        setSubmissionsError("");
      } catch (error) {
        if (!mounted) return;
        const normalized = {
          message: error?.message || "Unexpected contributions query error.",
          code: error?.code,
          details: error?.details,
        };
        logSupabaseError("community_submissions", normalized);
        setSubmissions([]);
        setSubmissionsError(formatQueryError(normalized));
      } finally {
        if (mounted) setSubmissionsLoading(false);
      }
    };

    void loadSubmissions();

    return () => {
      mounted = false;
    };
  }, []);

  const donationRankings = useMemo(
    () => buildDonationRankings(donations),
    [donations],
  );
  const contributionRankings = useMemo(
    () => buildContributionRankings(submissions),
    [submissions],
  );

  return (
    <main className="min-h-screen pb-16">
      <PageHeader
        eyebrow="Ranking board"
        title="Donations & contributions leaderboards"
        description="Top 5 and all-time rankings for supporters and crowdsourcing contributors."
        actions={
          <>
            <Link href="/info-board" className="btn-secondary">
              Contribute
            </Link>
            <Link href="/about#donate" className="btn-primary">
              Support the project
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {(donationsError || submissionsError) && (
          <InlineAlert tone="error" title="Ranking data could not be loaded">
            <ul className="space-y-1 text-xs leading-5">
              {donationsError && (
                <li>
                  <span className="font-bold">Donations:</span> {donationsError}
                </li>
              )}
              {submissionsError && (
                <li>
                  <span className="font-bold">Contributions:</span>{" "}
                  {submissionsError}
                </li>
              )}
            </ul>
          </InlineAlert>
        )}

        <section>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                Top 5 rankings
              </p>
              <h2 className="mt-1 text-2xl font-black tracking-[-0.03em] text-slate-950">
                Top 5 donations &amp; contributions
              </h2>
              <p className="mt-1 max-w-3xl text-sm leading-5 text-slate-500">
                Donations are ranked by total amount. Contributions are ranked by
                contribution amount/entries.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusPill tone="emerald">
                {donationRankings.length} donor{donationRankings.length === 1 ? "" : "s"}
              </StatusPill>
              <StatusPill tone="indigo">
                {contributionRankings.length} contributor
                {contributionRankings.length === 1 ? "" : "s"}
              </StatusPill>
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <LeaderboardCard
              title="Top 5 Donations"
              description="Ranked by total donation amount."
              count={Math.min(5, donationRankings.length)}
              loading={donationsLoading}
              error={donationsError}
              empty="No public donations to display yet."
            >
              <DonationLeaderboard rows={donationRankings.slice(0, 5)} />
            </LeaderboardCard>

            <LeaderboardCard
              title="Top 5 Contributions"
              description="Ranked by contribution amount/entries."
              count={Math.min(5, contributionRankings.length)}
              loading={submissionsLoading}
              error={submissionsError}
              empty="No public contribution rankings yet."
            >
              <ContributionLeaderboard rows={contributionRankings.slice(0, 5)} />
            </LeaderboardCard>
          </div>
        </section>

        <section>
          <div className="mb-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600">
              All rankings
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-[-0.03em] text-slate-950">
              All Donations &amp; Contributions
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-5 text-slate-500">
              Every qualifying donation and contribution entry, ordered descending.
            </p>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <LeaderboardCard
              title="All Donations"
              description="Complete donations ranking."
              count={donationRankings.length}
              loading={donationsLoading}
              error={donationsError}
              empty="No public donations to display yet."
            >
              <DonationLeaderboard rows={donationRankings} scrollable />
            </LeaderboardCard>

            <LeaderboardCard
              title="All Contributions"
              description="Complete contributions ranking."
              count={contributionRankings.length}
              loading={submissionsLoading}
              error={submissionsError}
              empty="No public contribution rankings yet."
            >
              <ContributionLeaderboard rows={contributionRankings} scrollable />
            </LeaderboardCard>
          </div>
        </section>
      </div>
    </main>
  );
}
