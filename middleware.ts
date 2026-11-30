// Kept to web-standard APIs (Request, URL, Response) with no imports so it
// works both as Next.js middleware and as Vercel Routing Middleware. When the
// project's framework preset was not Next.js, Vercel loaded this file as
// Routing Middleware in plain Node ESM, where `next/server` does not resolve
// and `request.cookies` / `request.nextUrl` do not exist. vercel.json now pins
// the preset to Next.js, but this file must not depend on that.
//
// Pages enforce sign-in on the server as well (lib/auth/page-actor.ts); this
// only redirects earlier and keeps the return path. X-Robots-Tag for private
// pages is set in next.config.ts headers().

/** Must match AUTH_SESSION_COOKIE in lib/auth/config.ts (checked by a test). */
export const SESSION_COOKIE = "vranceflex_session";

export const PROTECTED_PAGES = [
  "/dashboard",
  "/campaigns",
  "/leads",
  "/icp",
  "/replies",
  "/settings",
];

// Must match PRIVATE_ROBOTS_DIRECTIVE in lib/seo/private-pages.ts (checked by a test).
export const PRIVATE_ROBOTS = "noindex, nofollow, noarchive, nosnippet, noimageindex";

function matchesPath(pathname: string, paths: string[]) {
  return paths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function hasCookie(header: string | null, name: string) {
  if (!header) return false;
  return header
    .split(";")
    .some((part) => part.trim().split("=")[0]?.trim() === name);
}

export default function middleware(request: Request): Response | undefined {
  const url = new URL(request.url);
  if (!matchesPath(url.pathname, PROTECTED_PAGES)) return undefined;
  if (hasCookie(request.headers.get("cookie"), SESSION_COOKIE)) return undefined;

  const signIn = new URL("/sign-in", url);
  signIn.searchParams.set("next", `${url.pathname}${url.search}`);
  return new Response(null, {
    status: 307,
    headers: {
      Location: signIn.toString(),
      "X-Robots-Tag": PRIVATE_ROBOTS,
    },
  });
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
  ],
};
