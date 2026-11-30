import { NextResponse } from "next/server";
import { runDispatchTick } from "../../../../lib/server/dispatch-tick";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Invoked by the `dispatch` Vercel Schedule (see vercel.json), which sends
// `Authorization: Bearer $CRON_SECRET`. Without a secret the route stays closed.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  await runDispatchTick();
  return NextResponse.json({ ok: true });
}
