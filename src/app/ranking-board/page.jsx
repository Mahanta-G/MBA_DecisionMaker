"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/utils/supabaseClient";
import { InlineAlert, PageHeader, StatusPill } from "@/components/ui";
import ContributionCallout from "@/components/ContributionCallout";
import { useStudentProfile } from "@/hooks/useStudentProfile";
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

export default function RankingBoard() {
  const { user } = useStudentProfile();
  const [donations, setDonations] = useState([]);
  const [donationsLoading, setDonationsLoading] = useState(Boolean(supabase));
  const [donationsError, setDonationsError] = useState(
    supabase ? "" : "Online data services are not available right now.",
  );

  const [submissions, setSubmissions] = useState([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(Boolean(supabase));
  const [submissionsError, setSubmissionsError] = useState(
    supabase ? "" : "Online data services are not available right now.",
  );

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;

    const loadDonations = async () => {
      try {
        const { data, error } = await supabase
          .from("donations")
          .select(DONATION_SELECT)
          .eq("show_on_website", true)
          .order("amount", { ascending: false });

        if (!mounted) return;

        if (error) {
          logSupabaseError("donations", error);
          setDonations([]);
          setDonationsError(
            "Supporters could not be loaded right now. Please try again shortly.",
          );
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
        setDonationsError(
          "Supporters could not be loaded right now. Please try again shortly.",
        );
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
          .select(CONTRIBUTION_SELECT)
          .eq("status", "approved")
          .eq("review_flag", true);

        if (!mounted) return;

        if (error) {
          logSupabaseError("community_submissions", error);
          setSubmissions([]);
          setSubmissionsError(
            "Community contributions could not be loaded right now. Please try again shortly.",
          );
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
        setSubmissionsError(
          "Community contributions could not be loaded right now. Please try again shortly.",
        );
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
        title="People who keep CAT Helper going"
        description="A thank-you list of supporters and members who have shared verified college details with the community. Entries appear here only after review."
        actions={
          <>
            <Link
              href="/info-board?tab=submit#submit-data"
              className="btn-secondary"
            >
              Share college details
            </Link>
            <Link href="/about#donate" className="btn-primary">
              Support the project
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {(donationsError || submissionsError) && (
          <InlineAlert tone="error" title="This list could not be loaded">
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
              <h2 className="text-2xl font-black tracking-[-0.03em] text-slate-950">
                Top 5 supporters &amp; contributors
              </h2>
              <p className="mt-1 max-w-3xl text-sm leading-5 text-slate-500">
                Supporters are ranked by total amount given. Contributors are ranked by
                the amount and depth of college information they have shared.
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
              title="Top 5 supporters"
              description="Ranked by total amount given."
              count={Math.min(5, donationRankings.length)}
              loading={donationsLoading}
              error={donationsError}
              empty="No public donations to show yet."
            >
              <DonationLeaderboard rows={donationRankings.slice(0, 5)} />
            </LeaderboardCard>

            <LeaderboardCard
              title="Top 5 contributors"
              description="Ranked by the information they have shared."
              count={Math.min(5, contributionRankings.length)}
              loading={submissionsLoading}
              error={submissionsError}
              empty="No community contributions to show yet."
            >
              <ContributionLeaderboard rows={contributionRankings.slice(0, 5)} />
            </LeaderboardCard>
          </div>
        </section>

        <section>
          <div className="mb-3">
            <h2 className="text-2xl font-black tracking-[-0.03em] text-slate-950">
              Everyone who helped
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-5 text-slate-500">
              Every approved supporter and contributor, sorted from highest to lowest.
            </p>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <LeaderboardCard
              title="All supporters"
              description="Complete list of public supporters."
              count={donationRankings.length}
              loading={donationsLoading}
              error={donationsError}
              empty="No public donations to show yet."
            >
              <DonationLeaderboard rows={donationRankings} scrollable />
            </LeaderboardCard>

            <LeaderboardCard
              title="All contributors"
              description="Complete list of approved community contributors."
              count={contributionRankings.length}
              loading={submissionsLoading}
              error={submissionsError}
              empty="No community contributions to show yet."
            >
              <ContributionLeaderboard rows={contributionRankings} scrollable />
            </LeaderboardCard>
          </div>
        </section>

        <ContributionCallout signedIn={Boolean(user)} />
      </div>
    </main>
  );
}
