import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { runDispatcherTick } from "../../../../lib/server/dispatcher";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Frequent dispatcher wake-up for plans whose Cron Jobs can only run daily.
 * Call it every minute from an external scheduler with
 * `Authorization: Bearer $CRON_SECRET`. Without a secret the route stays closed.
 */
async function handle(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  await runDispatcherTick();
  return NextResponse.json({ ok: true });
}

export const GET = handle;
export const POST = handle;
