import { connection } from "next/server";
import { getSiteStatsCached } from "@/utils/siteStatsServer";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET() {
  await connection();

  try {
    const stats = await getSiteStatsCached();
    return Response.json(stats, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error(
      "[api/site-stats] Failed to load stats:",
      error?.message ?? error,
    );
    return Response.json(
      { error: "stats_unavailable" },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
