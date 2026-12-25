import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * OAuth cleanup and fallback routing:
 * - Supabase may redirect OAuth failures back to the Site URL with internal
 *   error details. Strip those from the address bar and show the login error.
 * - If the callback path is not allowlisted and Supabase falls back to the Site
 *   URL with a `code`, forward it to the server callback handler.
 */
export function proxy(request: NextRequest) {
  const { nextUrl } = request;
  const params = nextUrl.searchParams;
  const isCallback = nextUrl.pathname === "/auth/callback";

  if (!isCallback) {
    const hasOAuthError =
      params.has("error_code") ||
      params.has("error_description") ||
      (params.has("error") && params.get("error") !== "1");

    if (hasOAuthError) {
      const loginUrl = nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "?oauth_error=1";
      loginUrl.hash = "";
      return NextResponse.redirect(loginUrl);
    }
  }

  if (nextUrl.pathname === "/" && params.has("code") && !params.has("error")) {
    const callbackUrl = nextUrl.clone();
    callbackUrl.pathname = "/auth/callback";
    return NextResponse.redirect(callbackUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|auth/callback|api/|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
