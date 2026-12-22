import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { withAuth, type NextRequestWithAuth } from "next-auth/middleware";

import { LOCALE_HEADER, localeFromPath } from "@/i18n/config";

/**
 * Route protection at the edge.
 * - /admin/*   → only ADMIN or MANAGER; others are sent to /login.
 * - /account/* → any signed-in user.
 * Unauthenticated users hitting either area are redirected to /login with a
 * callbackUrl so they return after signing in.
 */
const protectRoutes = withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const role = req.nextauth.token?.role as string | undefined;

    if (pathname.startsWith("/admin")) {
      if (role !== "ADMIN" && role !== "MANAGER") {
        const url = new URL("/account", req.url);
        return NextResponse.redirect(url);
      }
    }
    return NextResponse.next();
  },
  {
    callbacks: {
      // Returning true = authorized; false → redirect to signIn page.
      authorized: ({ token }) => Boolean(token),
    },
    pages: {
      signIn: "/login",
    },
  }
);

export default function middleware(req: NextRequest, event: NextFetchEvent) {
  if (localeFromPath(req.nextUrl.pathname) === "kk") {
    const headers = new Headers(req.headers);
    headers.set(LOCALE_HEADER, "kk");
    return NextResponse.next({ request: { headers } });
  }
  return protectRoutes(req as NextRequestWithAuth, event);
}

export const config = {
  matcher: ["/kk", "/kk/:path*", "/admin/:path*", "/account/:path*"],
};
