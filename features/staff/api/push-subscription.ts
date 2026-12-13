import { NextResponse } from "next/server";
import { getDb } from "@/shared/server/db";
import { readSubscription } from "@/shared/server/push";

// proxy.ts lets only signed-in staff reach /api/staff.

/** Send this browser a notification for every new ticket. */
export async function POST(request: Request) {
  const sub = readSubscription(await request.json().catch(() => null));
  if (!sub) return NextResponse.json({ error: "Invalid subscription." }, { status: 400 });

  getDb()
    .prepare(
      `INSERT INTO staff_push_subscriptions (endpoint, p256dh, auth, lang, created_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang`
    )
    .run(sub.endpoint, sub.p256dh, sub.auth, sub.lang, Date.now());
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const body = (await request.json().catch(() => null)) as { endpoint?: unknown } | null;
  if (typeof body?.endpoint !== "string") return NextResponse.json({ error: "Missing endpoint." }, { status: 400 });
  getDb().prepare("DELETE FROM staff_push_subscriptions WHERE endpoint = ?").run(body.endpoint);
  return NextResponse.json({ success: true });
}
