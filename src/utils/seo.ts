export const SITE_URL = "https://cat-helper.kaitoo.workers.dev";
export const SITE_NAME = "CAT Helper";

// The requested title is 63 characters, so "Free" is omitted to stay under 60.
export const HOME_TITLE =
  "CAT College Predictor & B-School Call Calculator (2026–27)";

// The requested description is 174 characters, so it is tightened to fit
// under 160 without losing the main search phrases.
export const HOME_DESCRIPTION =
  "Calculate your IIM & top B-school admission chances for free. Compare CAT score vs percentile and composite cutoffs to see the percentile you need for a call.";

export const HOME_KEYWORDS = [
  "CAT college predictor",
  "free IIM call predictor",
  "CAT percentile calculator",
  "B-school comparison",
  "CAT score vs percentile",
  "IIM selection criteria",
];

export const WEB_APPLICATION_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  browserRequirements: "Requires JavaScript",
  isAccessibleForFree: true,
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "INR",
  },
  description:
    "Free CAT percentile and B-school call predictor for Indian MBA aspirants. Estimate CAT percentile and scaled scores, check IIM shortlisting criteria and composite score cutoffs, and compare B-schools to see the CAT percentile or score needed for a call.",
  featureList: [
    "CAT percentile and scaled score prediction",
    "IIM call cutoff and shortlisting criteria estimates",
    "B-school composite score breakdowns and comparison",
    "GD/PI score requirement calculator",
  ],
};

export const FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "How much CAT percentile is needed for an IIM call?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "IIM call cutoffs change by institute, category, sectional score, and academic profile. CAT Helper compares your CAT percentile or scaled score with recent institute cutoffs and shows the profile and GD/PI requirements behind each estimate.",
      },
    },
    {
      "@type": "Question",
      name: "How are B-school composite scores calculated?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "B-schools combine CAT marks, academic scores, work experience, diversity, and other profile inputs using institute-specific weights, then add GD/PI or interview scores for the final composite score. CAT Helper shows the weights, cutoffs, and score gap used in each prediction.",
      },
    },
    {
      "@type": "Question",
      name: "Is this CAT college predictor free?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. CAT Helper is free to use, does not require sign-up to try the calculator, has no ads, and does not sell your data.",
      },
    },
    {
      "@type": "Question",
      name: "What is the difference between CAT score and percentile?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "CAT score is the marks you get in each section and overall, while percentile shows the percentage of candidates who scored below you. CAT Helper supports both score-based and percentile-based predictions.",
      },
    },
  ],
};

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
