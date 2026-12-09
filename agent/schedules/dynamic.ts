import { defineSchedule } from "eve/schedules";
import { runDispatcherTick } from "../../lib/server/dispatcher";

/**
 * Daily safety-net run of the dispatcher.
 *
 * Vercel Hobby only allows Cron Jobs that run once a day, and Vercel turns
 * every eve schedule into a Cron Job, so this cannot be per-minute on Hobby.
 * The frequent wake-up comes from an external scheduler calling
 * `/api/cron/dispatch` (see README, "Dispatcher"). On a Pro plan you can set
 * this back to "* * * * *" and drop the external caller.
 */
export default defineSchedule({
  cron: "0 5 * * *",
  run({ waitUntil }) {
    waitUntil(runDispatcherTick());
  },
});
