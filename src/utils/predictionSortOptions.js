/**
 * Sort options shared by the landing page results and the home dashboard.
 * @param {boolean} isTarget
 */
export function getPredictionSortOptions(isTarget) {
  return [
    { value: "best", label: "Best match" },
    ...(isTarget
      ? [
          {
            value: "targetCat",
            label: "Target CAT score: lowest",
            direction: "asc",
          },
        ]
      : [
          {
            value: "chance",
            label: "Call chance: highest",
            direction: "desc",
          },
        ]),
    {
      value: "tier",
      label: "College rank: Tier 1 first",
      direction: "asc",
    },
    {
      value: "placement",
      label: "Placement: highest",
      direction: "desc",
    },
    { value: "fees", label: "Fees: lowest", direction: "asc" },
    { value: "roi", label: "ROI: highest", direction: "desc" },
    ...(isTarget
      ? []
      : [
          {
            value: "gdpi",
            label: "Easiest GD/PI",
            direction: "asc",
          },
        ]),
  ];
}
