export const MILESTONES = [
  {
    target: 100,
    key: "playlist",
    title: "Free CAT preparation playlist",
    shortTitle: "Free prep playlist",
    reward:
      "A free, organised YouTube playlist to help you prepare for CAT and work towards 90+ percentile with steady study.",
    shortReward: "Free CAT preparation playlist",
    poll: false,
  },
  {
    target: 1000,
    key: "feature_1",
    title: "Community-chosen feature #1",
    shortTitle: "Feature #1",
    reward:
      "The first feature picked by members through a community poll.",
    shortReward: "Community feature poll",
    poll: true,
  },
  {
    target: 10000,
    key: "feature_2",
    title: "Community-chosen feature #2",
    shortTitle: "Feature #2",
    reward:
      "Another feature chosen by members from ideas shared on the site.",
    shortReward: "Community feature poll",
    poll: true,
  },
  {
    target: 100000,
    key: "feature_3",
    title: "Community-chosen feature #3",
    shortTitle: "Feature #3",
    reward:
      "A major feature shaped by the community's ideas and votes.",
    shortReward: "Community feature poll",
    poll: true,
  },
  {
    target: 200000,
    key: "feature_4",
    title: "Community-chosen feature #4",
    shortTitle: "Feature #4",
    reward:
      "A big milestone feature picked by members from their most-requested ideas.",
    shortReward: "Community feature poll",
    poll: true,
  },
];

export const MILESTONE_EXPLANATION =
  "This is a small, independent project, so every member helps it grow. At 100 members, the free CAT preparation playlist opens for everyone. At 1,000, 10,000, 100,000, and 200,000 members, the community votes on the next feature to build. Share your ideas in the message box to help choose what comes next.";

export function toSafeCount(value) {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.floor(parsed);
}

export function formatCount(value) {
  return toSafeCount(value).toLocaleString("en-IN");
}

export function getMilestoneView(totalUsers) {
  const users = toSafeCount(totalUsers);
  const tiers = MILESTONES.map((milestone) => {
    const unlocked = users >= milestone.target;
    const progress = Math.min(
      100,
      Math.max(0, (users / milestone.target) * 100),
    );
    return {
      ...milestone,
      unlocked,
      progress,
      status: unlocked ? "Available" : "Coming soon",
      pollLabel: milestone.poll
        ? unlocked
          ? "Community poll open"
          : "Poll opens at this milestone"
        : unlocked
          ? "Available"
          : "Coming soon",
    };
  });
  const allUnlocked = tiers.every((tier) => tier.unlocked);
  const next = tiers.find((tier) => !tier.unlocked) ?? tiers[tiers.length - 1];
  const remaining = allUnlocked ? 0 : Math.max(0, next.target - users);
  const nextProgress = allUnlocked
    ? 100
    : Math.min(100, Math.max(0, (users / next.target) * 100));

  return {
    users,
    tiers,
    next,
    nextTarget: next.target,
    allUnlocked,
    remaining,
    nextProgress,
  };
}
