import { beforeEach, describe, expect, it, vi } from "vitest";

const runDispatcherTick = vi.fn(async () => undefined);
vi.mock("../../../../lib/server/dispatcher", () => ({ runDispatcherTick }));

function request(authorization?: string) {
  return new Request("http://localhost/api/cron/dispatch", {
    headers: authorization ? { authorization } : {},
  });
}

describe("GET /api/cron/dispatch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CRON_SECRET = "cron-secret-for-tests";
  });

  it("runs one dispatcher tick with the right secret", async () => {
    const { GET } = await import("./route");
    const response = await GET(request("Bearer cron-secret-for-tests"));
    expect(response.status).toBe(200);
    expect(runDispatcherTick).toHaveBeenCalledTimes(1);
  });

  it("rejects a missing or wrong secret", async () => {
    const { GET } = await import("./route");
    expect((await GET(request())).status).toBe(401);
    expect((await GET(request("Bearer wrong"))).status).toBe(401);
    expect(runDispatcherTick).not.toHaveBeenCalled();
  });

  it("stays closed when CRON_SECRET is not set", async () => {
    delete process.env.CRON_SECRET;
    const { GET } = await import("./route");
    expect((await GET(request("Bearer "))).status).toBe(401);
    expect(runDispatcherTick).not.toHaveBeenCalled();
  });
});
