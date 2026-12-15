export const MILESTONES = [
  {
    target: 10,
    key: "playlist",
    title: "Curated Free YouTube Playlist for CAT Preparation",
    shortTitle: "Free CAT Prep Playlist",
    reward:
      "A curated free YouTube playlist structured to help aspirants aim for 90+ percentile if studied consistently.",
    shortReward: "Free curated 90+ percentile CAT YouTube playlist",
    poll: false,
  },
  {
    target: 100,
    key: "feature_1",
    title: "Community-Voted Feature Drop #1",
    shortTitle: "Feature Drop #1",
    reward:
      "Selected via a live community poll based on feature requests and messages sent by users.",
    shortReward: "Community-voted feature poll",
    poll: true,
  },
  {
    target: 1000,
    key: "feature_2",
    title: "Community-Voted Feature Drop #2",
    shortTitle: "Feature Drop #2",
    reward:
      "Selected via a live community poll from user-submitted feature requests and messages.",
    shortReward: "Community-voted feature poll",
    poll: true,
  },
  {
    target: 10000,
    key: "feature_3",
    title: "Community-Voted Feature Drop #3",
    shortTitle: "Feature Drop #3",
    reward:
      "Selected via a live community poll from user-submitted feature requests and messages.",
    shortReward: "Community-voted feature poll",
    poll: true,
  },
];

export const MILESTONE_EXPLANATION =
  "Whenever a milestone (100, 1,000, or 10,000 users) is achieved, a community poll opens up featuring the top feature requests messaged by users — and the winning feature gets built next. At 10 users, the curated free YouTube playlist for CAT preparation (structured to help aspirants aim for 90+ percentile if studied consistently) unlocks automatically.";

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
      status: unlocked ? "Unlocked" : "Locked",
      pollLabel: milestone.poll
        ? unlocked
          ? "Community poll open"
          : "Poll Open When Reached"
        : unlocked
          ? "Unlocked"
          : "Locked",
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
