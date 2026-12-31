import type { MetadataRoute } from "next";
import { SITE_URL } from "@/utils/seo";

const routes = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/college-prediction", changeFrequency: "weekly", priority: 0.9 },
  { path: "/college-comparison", changeFrequency: "monthly", priority: 0.8 },
  { path: "/insights", changeFrequency: "monthly", priority: 0.7 },
  { path: "/info-board", changeFrequency: "weekly", priority: 0.6 },
  { path: "/home", changeFrequency: "monthly", priority: 0.5 },
  { path: "/prep-helper", changeFrequency: "monthly", priority: 0.5 },
  { path: "/about", changeFrequency: "monthly", priority: 0.5 },
  { path: "/ranking-board", changeFrequency: "weekly", priority: 0.4 },
  { path: "/login", changeFrequency: "yearly", priority: 0.3 },
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map(({ path, changeFrequency, priority }) => ({
    url: path === "/" ? SITE_URL : `${SITE_URL}${path}`,
    changeFrequency,
    priority,
  }));
}
