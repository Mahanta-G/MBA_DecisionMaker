"use client";

import HelpGuideDialog from "@/components/HelpGuideDialog";

const GUIDE_STEPS = [
  {
    title: "Preview a change",
    body: "Open the what-if simulator and move the sliders or change the Yes/No toggles. The college list and detailed breakdown update as you change CAT percentile, marks, work experience, graduation percentage, or profile flags.",
  },
  {
    title: "Compare the result",
    body: "Check call chances, conversion chances, GD/PI requirements, cutoffs, and the detailed college breakdown to see how the simulated profile changes your options.",
  },
  {
    title: "Apply or reset",
    body: "Nothing is saved until you apply it. Use Save these changes to my profile to copy the simulation into your saved profile, or Reset changes to return to your saved details.",
  },
  {
    title: "Edit the rest of your details",
    body: "Use Update my details inside the simulator when you need to change category, gender, graduation degree, academic marks, or other fields that are not in the simulator.",
  },
];

const GUIDE_TIPS = [
  "The simulator is only a preview. It does not change your saved profile until you apply it.",
  "The overall marks slider rebalances section marks proportionally so colleges that use section scores also update.",
];

export default function WhatIfGuideDialog({
  open,
  onClose,
  returnFocusRef = null,
}) {
  return (
    <HelpGuideDialog
      open={open}
      onClose={onClose}
      returnFocusRef={returnFocusRef}
      dialogTitleId="what-if-guide-title"
      title="How to use the what-if simulator"
      intro="Preview different scores and profile changes without saving them yet."
      steps={GUIDE_STEPS}
      tips={GUIDE_TIPS}
      closeLabel="Close what-if guide"
    />
  );
}
