import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { sanitizeNextPath } from "@/utils/navigation";
import { OAUTH_NEXT_COOKIE } from "@/utils/oauth";
import {
  PROFILE_DETAIL_COLUMNS,
  hasUserProfileDetails,
} from "@/utils/profileData";
import { mergeSameEmailProfiles } from "@/utils/profileMerge";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const NO_STORE = "no-store";

function redirectResponse(request, destination) {
  const response = NextResponse.redirect(new URL(destination, request.url));
  response.headers.set("Cache-Control", NO_STORE);
  return response;
}

function clearOAuthNextCookie(response, request) {
  const secure = new URL(request.url).protocol === "https:";
  response.cookies.set(OAUTH_NEXT_COOKIE, "", {
    path: "/",
    maxAge: 0,
    sameSite: "lax",
    secure,
  });
}

function loginErrorRedirect(request) {
  const response = redirectResponse(request, "/login?oauth_error=1");
  clearOAuthNextCookie(response, request);
  return response;
}

function readRequestedNextPath(request) {
  const raw = request.cookies.get(OAUTH_NEXT_COOKIE)?.value;
  if (!raw) return null;
  try {
    return sanitizeNextPath(decodeURIComponent(raw));
  } catch {
    return null;
  }
}

function readUserFullName(user) {
  const metadata = user?.user_metadata ?? {};
  const candidate =
    metadata.full_name ?? metadata.name ?? metadata.display_name;
  return typeof candidate === "string" ? candidate.trim() : "";
}

function isMissingIdentityColumnError(error) {
  if (!error) return false;
  const message = String(error.message ?? "");
  return (
    error.code === "PGRST204" ||
    (/column|schema cache/i.test(message) && /email|full_name/i.test(message))
  );
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error");

  if (oauthError || !code || !supabaseUrl || !supabaseKey) {
    return loginErrorRedirect(request);
  }

  const cookieStore = await cookies();
  let authHeaders = {};
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value, options }) => {
          try {
            cookieStore.set(name, value, options);
          } catch {
            // The redirect response below still carries the clear error path.
          }
        });
        if (headers) Object.assign(authHeaders, headers);
      },
    },
  });

  let user = null;
  try {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data?.user) return loginErrorRedirect(request);
    user = data.user;
  } catch (error) {
    console.error("Google sign-in callback failed:", error?.message);
    return loginErrorRedirect(request);
  }

  try {
    const mergeResult = await mergeSameEmailProfiles(user);
    if (mergeResult?.error) {
      console.error(
        "Could not merge same-email profiles after Google sign-in:",
        mergeResult.error.message,
      );
    }
  } catch (error) {
    console.error(
      "Could not merge same-email profiles after Google sign-in:",
      error?.message ?? error,
    );
  }

  const identityUpdate = { updated_at: new Date().toISOString() };
  if (typeof user.email === "string" && user.email.trim()) {
    identityUpdate.email = user.email.trim();
  }
  const fullName = readUserFullName(user);
  if (fullName) identityUpdate.full_name = fullName;
  if (identityUpdate.email || identityUpdate.full_name) {
    try {
      const { error: identityError } = await supabase
        .from("user_profiles")
        .update(identityUpdate)
        .eq("user_id", user.id);
      if (identityError && !isMissingIdentityColumnError(identityError)) {
        console.error(
          "Could not update profile identity after Google sign-in:",
          identityError.message,
        );
      }
    } catch (error) {
      console.error(
        "Could not update profile identity after Google sign-in:",
        error?.message,
      );
    }
  }

  let hasDetails = false;
  try {
    const { data: profileRow, error: profileError } = await supabase
      .from("user_profiles")
      .select(PROFILE_DETAIL_COLUMNS.join(","))
      .eq("user_id", user.id)
      .maybeSingle();
    if (profileError) {
      console.error(
        "Could not check profile details after Google sign-in:",
        profileError.message,
      );
    } else {
      hasDetails = hasUserProfileDetails(profileRow);
    }
  } catch (error) {
    console.error("Could not check profile details after Google sign-in:", error?.message);
  }

  const requestedNext = readRequestedNextPath(request);
  const destination = hasDetails
    ? requestedNext ?? "/home"
    : "/?setup=1#profile-details";
  const response = redirectResponse(request, destination);
  clearOAuthNextCookie(response, request);
  for (const [key, value] of Object.entries(authHeaders)) {
    response.headers.set(key, value);
  }
  return response;
}
