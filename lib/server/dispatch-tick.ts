import { processDueDeliveryJobs } from "./delivery-worker";
import { pollMailboxReplies } from "./mailbox-poller";
import { refreshStaleDomains } from "./mailbox-store";
import { getVoiceDialer, liveKitConfigFromEnv } from "./voice-dialer";
import { processVoiceQueue } from "./voice-orchestrator";

/**
 * How long one tick keeps draining due delivery jobs. The route's function
 * limit is 300s; this leaves room for the last batch and the other tasks.
 */
const DRAIN_BUDGET_MS = 200_000;

function logFailure(task: string) {
  return (error: unknown) => {
    console.error(`[dispatch] ${task} failed`, error instanceof Error ? error.message : error);
  };
}

/** Places due voice calls. Does nothing on a deployment without LiveKit or a public URL. */
async function runVoiceQueue() {
  const base = process.env.APP_BASE_URL?.trim().replace(/\/+$/, "");
  if (!base || !liveKitConfigFromEnv()) return;
  await processVoiceQueue({ dialer: getVoiceDialer(), reportUrl: `${base}/api/voice/worker/report` });
}

/**
 * Ticks are minutes apart (every 15 on Hobby), so one batch per tick would cap
 * throughput. Keep claiming batches until nothing due is left or the time
 * budget runs out. Per-org daily caps are still enforced per job.
 */
export async function drainDeliveryJobs(
  runBatch = processDueDeliveryJobs,
  budgetMs = DRAIN_BUDGET_MS,
  now: () => number = Date.now,
) {
  const startedAt = now();
  let batches = 0;
  let claimed = 0;
  while (now() - startedAt < budgetMs) {
    const result = await runBatch();
    batches += 1;
    claimed += result.claimed;
    // An empty or fully-contended batch means there is nothing more to do now.
    if (result.examined === 0 || result.claimed === 0) break;
  }
  return { batches, claimed };
}

/**
 * The sole production dispatcher, invoked by the `dispatch` Vercel Schedule.
 * Application rows hold the tenant-specific cadence; the schedule only supplies
 * the wake-up. Each task throttles itself (inboxes every 5 minutes, domain DNS
 * once a day), and every claim is atomic, so overlapping or repeated ticks are safe.
 */
export async function runDispatchTick() {
  await Promise.all([
    drainDeliveryJobs().catch(logFailure("delivery")),
    pollMailboxReplies(50).catch(logFailure("mailbox replies")),
    refreshStaleDomains(20).catch(logFailure("domain health")),
    runVoiceQueue().catch(logFailure("voice calls")),
  ]);
}
