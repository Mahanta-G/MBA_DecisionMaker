"use client";

import HelpGuideDialog from "@/components/HelpGuideDialog";

const GUIDE_STEPS = [
  {
    title: "Overview",
    body: "See every college in one table. Swipe or scroll sideways to compare fees, seats, placements, stipends, cutoffs, call chances, ROI, and difficulty. Multi-year values stay together in one cell, with one sample comparison at the bottom.",
  },
  {
    title: "Placement & stipend",
    body: "Explore four-year placement and stipend trends with bar or line charts. Pick as many colleges as you like; if you add more than four, we suggest adding another comparison panel for easier visibility.",
  },
  {
    title: "Custom compare",
    body: "Pick any number of colleges and open the Attributes button to choose columns. All attributes are shown by default; three or more colleges switch to the table automatically, while one or two can use charts.",
  },
];

const GUIDE_TIPS = [
  <>
    College columns start <strong>unpinned</strong> so tables stay wide on
    phones. Tap <strong>Pin column</strong> in the College header to keep names
    visible while you scroll, or <strong>Unpin column</strong> to release it.
  </>,
  <>
    Need to fix a detail, fill a gap, or add a new college to the database? Use{" "}
    <strong>Add or correct college details</strong> below any table to share
    what you know.
  </>,
];

export default function ComparisonGuideDialog({
  open,
  onClose,
  returnFocusRef = null,
}) {
  return (
    <HelpGuideDialog
      open={open}
      onClose={onClose}
      returnFocusRef={returnFocusRef}
      dialogTitleId="comparison-guide-title"
      title="How to compare colleges"
      intro="Three ways to compare, depending on what you need."
      steps={GUIDE_STEPS}
      tips={GUIDE_TIPS}
      closeLabel="Close comparison guide"
    />
  );
}
