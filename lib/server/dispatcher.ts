import { processDueDeliveryJobs } from "./delivery-worker";
import { pollMailboxReplies } from "./mailbox-poller";
import { refreshStaleDomains } from "./mailbox-store";
import { getVoiceDialer, liveKitConfigFromEnv } from "./voice-dialer";
import { processVoiceQueue } from "./voice-orchestrator";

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
 * One dispatcher tick: sends due outreach, polls inboxes, refreshes domain
 * health and places due voice calls. Application rows hold each tenant's
 * cadence and every task throttles itself (inboxes every 5 minutes, domain DNS
 * once a day), so calling this more often than needed is safe. Failures are
 * logged per task and never stop the other tasks.
 */
export async function runDispatcherTick(): Promise<void> {
  await Promise.all([
    processDueDeliveryJobs().catch(logFailure("delivery")),
    pollMailboxReplies().catch(logFailure("mailbox replies")),
    refreshStaleDomains().catch(logFailure("domain health")),
    runVoiceQueue().catch(logFailure("voice calls")),
  ]);
}
