import { describe, expect, it, vi } from "vitest";

vi.mock("./delivery-worker", () => ({ processDueDeliveryJobs: vi.fn() }));
vi.mock("./mailbox-poller", () => ({ pollMailboxReplies: vi.fn() }));
vi.mock("./mailbox-store", () => ({ refreshStaleDomains: vi.fn() }));
vi.mock("./voice-dialer", () => ({ getVoiceDialer: vi.fn(), liveKitConfigFromEnv: vi.fn() }));
vi.mock("./voice-orchestrator", () => ({ processVoiceQueue: vi.fn() }));

const { drainDeliveryJobs } = await import("./dispatch-tick");

const batch = (examined: number, claimed = examined) => ({ examined, claimed });

describe("drainDeliveryJobs", () => {
  it("keeps claiming batches until nothing is due", async () => {
    const process = vi.fn()
      .mockResolvedValueOnce(batch(20))
      .mockResolvedValueOnce(batch(20))
      .mockResolvedValueOnce(batch(3))
      .mockResolvedValueOnce(batch(0));
    expect(await drainDeliveryJobs(process as never, 60_000)).toEqual({ batches: 4, claimed: 43 });
  });

  it("stops when another tick claimed everything", async () => {
    const process = vi.fn().mockResolvedValue(batch(20, 0));
    expect(await drainDeliveryJobs(process as never, 60_000)).toEqual({ batches: 1, claimed: 0 });
  });

  it("stops when the time budget runs out", async () => {
    let clock = 0;
    const process = vi.fn(async () => {
      clock += 40_000;
      return batch(20);
    });
    expect(await drainDeliveryJobs(process as never, 100_000, () => clock)).toEqual({ batches: 3, claimed: 60 });
  });
});
