import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { isPublicPath } from "@/lib/auth/routes";

// First layer of protection: send requests without a session cookie to /login.
// It only checks that the cookie exists (no database call), so it's fast but not proof:
// a forged or expired cookie gets past it. requireSession() in each page and
// authedAction()/authedRoute() do the real check. See docs/adr/0002-auth-design.md.
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (isPublicPath(pathname) || getSessionCookie(request)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  const login = new URL("/login", request.url);
  if (pathname !== "/") login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  // Skip static files: build output, images, and anything with a file extension
  // in the root (favicon.ico, icons/*.png, apple-icon.png).
  matcher: ["/((?!_next/static|_next/image|icons/|.*\\.(?:ico|png|svg|jpg|jpeg|webp|txt|xml)$).*)"],
};
