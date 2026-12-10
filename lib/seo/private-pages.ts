// Private pages must never be indexed. next.config.ts applies these headers;
// middleware.ts runs as Vercel Routing Middleware and cannot add headers to
// requests it passes through.
export const PRIVATE_ROBOTS_DIRECTIVE =
  "noindex, nofollow, noarchive, nosnippet, noimageindex";

export const NON_INDEXABLE_PAGES = [
  "/dashboard",
  "/campaigns",
  "/leads",
  "/icp",
  "/replies",
  "/settings",
  "/forgot-password",
  "/invites",
  "/session-tasks",
  "/sign-in",
  "/sign-up",
];

export function privateRobotsHeaders() {
  return NON_INDEXABLE_PAGES.flatMap((path) =>
    [path, `${path}/:rest*`].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: PRIVATE_ROBOTS_DIRECTIVE }],
    })),
  );
}
