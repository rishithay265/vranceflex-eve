import { describe, expect, it } from "vitest";
import { AUTH_SESSION_COOKIE } from "./lib/auth/config";
import { PRIVATE_ROBOTS_DIRECTIVE } from "./lib/seo/private-pages";
import middleware, { PRIVATE_ROBOTS, SESSION_COOKIE, hasCookie } from "./middleware";

const get = (path: string, cookie?: string) =>
  middleware(new Request(`https://vranceflex.online${path}`, { headers: cookie ? { cookie } : {} }));

describe("middleware", () => {
  it("uses the same cookie name as the auth config", () => {
    expect(SESSION_COOKIE).toBe(AUTH_SESSION_COOKIE);
    expect(PRIVATE_ROBOTS).toBe(PRIVATE_ROBOTS_DIRECTIVE);
  });

  it("passes public pages, APIs and eve routes through", () => {
    for (const path of ["/", "/pricing", "/api/cron/dispatch", "/eve/v1/health", "/dashboards"]) {
      expect(get(path)).toBeUndefined();
    }
  });

  it("redirects a signed-out visitor to sign-in with the return path", () => {
    const response = get("/campaigns/abc?tab=leads");
    expect(response?.status).toBe(307);
    expect(response?.headers.get("location")).toBe(
      "https://vranceflex.online/sign-in?next=%2Fcampaigns%2Fabc%3Ftab%3Dleads",
    );
    expect(response?.headers.get("x-robots-tag")).toContain("noindex");
  });

  it("lets a signed-in visitor through", () => {
    expect(get("/dashboard", `theme=dark; ${AUTH_SESSION_COOKIE}=token`)).toBeUndefined();
  });

  it("matches the cookie by exact name", () => {
    expect(hasCookie(`${AUTH_SESSION_COOKIE}_old=x`, AUTH_SESSION_COOKIE)).toBe(false);
    expect(hasCookie(null, AUTH_SESSION_COOKIE)).toBe(false);
  });
});
