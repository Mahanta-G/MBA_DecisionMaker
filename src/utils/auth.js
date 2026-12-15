/**
 * Resolve the current Supabase auth user reliably. `getUser()` validates the
 * session with the Auth server; if that fails (for example due to a transient
 * network issue) we fall back to the cached session instead of falsely treating
 * a signed-in user as logged out.
 */
export async function resolveAuthUser(client) {
  if (!client) return null;

  try {
    const { data } = await client.auth.getUser();
    if (data?.user) return data.user;
  } catch {
    // Fall through to the cached session below.
  }

  try {
    const { data } = await client.auth.getSession();
    return data?.session?.user ?? null;
  } catch {
    return null;
  }
}
