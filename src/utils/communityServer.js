import { getWriteClient } from "@/utils/serverSupabase";

export async function getCommunityUsername(user) {
  const client = getWriteClient();
  if (client && user?.id) {
    try {
      const { data } = await client
        .from("user_profiles")
        .select("username")
        .eq("user_id", user.id)
        .maybeSingle();
      const dbUsername =
        typeof data?.username === "string" ? data.username.trim() : "";
      if (dbUsername) return dbUsername.slice(0, 60);
    } catch {
      // Fall back to auth metadata when the profile lookup is unavailable.
    }
  }

  const metadata = user?.user_metadata ?? {};
  const candidates = [
    metadata.username,
    metadata.preferred_username,
    metadata.user_name,
    metadata.display_name,
    metadata.full_name,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim().slice(0, 60);
    }
  }
  return "";
}
