// Which paths are reachable without a session. Everything else needs one.
// Static files (/_next/*, icons, favicon) are excluded by the matcher in src/proxy.ts.
const PUBLIC_PREFIXES = ["/login", "/api/auth", "/~offline", "/serwist"];
const PUBLIC_EXACT = ["/manifest.webmanifest"];

export function isPublicPath(pathname: string): boolean {
  return (
    PUBLIC_EXACT.includes(pathname) ||
    PUBLIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  );
}

/**
 * Where to go after signing in. Only same-site paths are allowed, so a crafted
 * `/login?next=https://evil.com` link can't send someone elsewhere (an open redirect).
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (isPublicPath(new URL(next, "http://x").pathname)) return "/";
  return next;
}
