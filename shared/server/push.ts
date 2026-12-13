import "server-only";
import fs from "fs";
import path from "path";
import { generateVAPIDKeys, sendNotification, setVapidDetails, WebPushError } from "web-push";
import { getDb, type PrintFile, type Ticket } from "@/shared/server/db";
import { MESSAGES } from "@/shared/i18n/messages";
import { progressEvents, ticketProgress, type ProgressEvent, type TicketProgress } from "@/shared/lib/ticket-progress";

type Keys = { publicKey: string; privateKey: string };
let keys: Keys | null = null;

/** VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY, or a pair generated once and kept in data/ so subscriptions survive restarts. */
function getKeys(): Keys {
  if (keys) return keys;
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    keys = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  } else {
    const file = path.join(process.cwd(), "data", ".vapid.json");
    try {
      keys = JSON.parse(fs.readFileSync(file, "utf8")) as Keys;
    } catch {
      keys = generateVAPIDKeys();
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(keys), { mode: 0o600 });
    }
  }
  // Push services want a real contact; Apple rejects localhost-style subjects.
  setVapidDetails(process.env.VAPID_SUBJECT || "mailto:noreply@example.com", keys.publicKey, keys.privateKey);
  return keys;
}

const KEY = /^[A-Za-z0-9_-]{8,200}$/;

/** A browser's PushSubscription, checked before it is stored: these come from the open internet. */
export function readSubscription(body: unknown) {
  const b = body as { subscription?: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }; lang?: unknown };
  const endpoint = b?.subscription?.endpoint;
  const { p256dh, auth } = b?.subscription?.keys ?? {};
  if (typeof endpoint !== "string" || endpoint.length > 1024 || !endpoint.startsWith("https://")) return null;
  try {
    new URL(endpoint);
  } catch {
    return null;
  }
  if (typeof p256dh !== "string" || !KEY.test(p256dh) || typeof auth !== "string" || !KEY.test(auth)) return null;
  const lang = typeof b.lang === "string" && b.lang in MESSAGES ? b.lang : "en";
  return { endpoint, p256dh, auth, lang };
}

type Sub = { endpoint: string; p256dh: string; auth: string; lang: string };
type Note = { title: string; body: string; url: string; tag: string };

/** Sends one notification; `forget` runs when the browser has dropped the subscription for good. */
async function deliver(sub: Sub, note: Note, forget: () => void) {
  try {
    await sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(note), { TTL: 60 * 60 * 6 });
  } catch (err) {
    if (err instanceof WebPushError && (err.statusCode === 404 || err.statusCode === 410)) forget();
    else console.warn("Push notification failed:", err instanceof Error ? err.message : err);
  }
}

function message(lang: string, key: string, values: Record<string, string>) {
  return (MESSAGES[lang]?.[key] || MESSAGES.en[key]).replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all);
}

/** Tells every staff device that asked about a new ticket. Never throws: the upload already succeeded. */
export async function notifyStaffNewTicket(ticket: { id: string; code: string; name: string; files: number }) {
  try {
    const db = getDb();
    const subs = db.prepare("SELECT endpoint, p256dh, auth, lang FROM staff_push_subscriptions").all() as Sub[];
    if (subs.length === 0) return;

    getKeys();
    const values = { name: ticket.name, code: ticket.code, count: String(ticket.files) };
    await Promise.all(
      subs.map((sub) =>
        deliver(
          sub,
          { title: message(sub.lang, "staff_new_title", values), body: message(sub.lang, "staff_new_body", values), url: `/staff/dashboard/${ticket.id}`, tag: ticket.id },
          () => db.prepare("DELETE FROM staff_push_subscriptions WHERE endpoint = ?").run(sub.endpoint)
        )
      )
    );
  } catch (err) {
    console.error("notifyStaffNewTicket failed:", err);
  }
}

export function getVapidPublicKey() {
  return getKeys().publicKey;
}

export function ticketFiles(ticketId: string) {
  return getDb().prepare("SELECT status FROM print_files WHERE ticket_id = ?").all(ticketId) as Pick<PrintFile, "status">[];
}

const COLUMN: Record<ProgressEvent, string> = { printing: "notified_printing_at", ready: "notified_ready_at" };

/**
 * Sends "printing" / "ready" push notifications for a ticket whose files just changed.
 * Never throws: a push failure must not fail the staff action that caused it.
 */
export async function notifyTicketProgress(ticketId: string, before: TicketProgress) {
  try {
    const db = getDb();
    const events = progressEvents(before, ticketProgress(ticketFiles(ticketId)));
    if (events.length === 0) return;

    const ticket = db.prepare("SELECT * FROM tickets WHERE id = ?").get(ticketId) as
      | (Ticket & { notified_printing_at: number | null; notified_ready_at: number | null })
      | undefined;
    if (!ticket) return;
    // Claim each event before sending, so two quick status changes can't both send it.
    const fresh = events.filter(
      (e) => (db.prepare(`UPDATE tickets SET ${COLUMN[e]} = ? WHERE id = ? AND ${COLUMN[e]} IS NULL`).run(Date.now(), ticketId) as { changes: number }).changes > 0
    );
    // "Ready" says it all; don't send "printing" in the same breath.
    const event = fresh.includes("ready") ? "ready" : fresh[0];
    if (!event) return;

    const subs = db
      .prepare("SELECT endpoint, p256dh, auth, lang FROM push_subscriptions WHERE ticket_id = ?")
      .all(ticketId) as { endpoint: string; p256dh: string; auth: string; lang: string }[];
    if (subs.length === 0) return;

    getKeys();
    await Promise.all(
      subs.map((sub) => {
        const text = (key: string) => message(sub.lang, key, { code: ticket.ticket_code });
        const note = { title: text(`notify_${event}_title`), body: text(`notify_${event}_body`), url: `/ticket/${ticket.id}`, tag: ticket.id };
        return deliver(sub, note, () => db.prepare("DELETE FROM push_subscriptions WHERE endpoint = ? AND ticket_id = ?").run(sub.endpoint, ticketId));
      })
    );
  } catch (err) {
    console.error("notifyTicketProgress failed:", err);
  }
}
