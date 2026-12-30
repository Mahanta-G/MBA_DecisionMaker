import { InlineAlert } from "@/components/ui";

export default function TargetCutoffNotice({ className = "" }) {
  return (
    <InlineAlert
      tone="info"
      title="Some target cutoffs use consideration / gate cutoffs"
      className={className}
    >
      For some institutes, I could not find a verified source for their latest
      PI-shortlist cutoff (composite score or percentile). For those colleges, the
      target shown here uses their consideration / gate cutoff instead of the
      PI-shortlist cutoff. Please read those targets as a guide, not an official
      cutoff — and if you have a verified source, share it on the Community page.
    </InlineAlert>
  );
}
