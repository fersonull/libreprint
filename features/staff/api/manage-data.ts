import { NextResponse, type NextRequest } from "next/server";
import { getDb, type PrintFile } from "@/shared/server/db";
import { emitStatusUpdate } from "@/shared/server/live-updates";
import { printOptionsError, type FileOptions } from "@/shared/server/print-options";
import { deleteFile } from "@/shared/server/storage";
import { RETENTION_DAYS } from "@/features/upload/limits";
import { recordDocuments } from "../records";

// proxy.ts lets only signed-in staff reach /api/staff.

type Params = { params: Promise<{ id: string }> };

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const ok = (body: object = {}) => NextResponse.json({ success: true, ...body });

const findFile = (id: string) => getDb().prepare("SELECT * FROM print_files WHERE id = ?").get(id) as PrintFile | undefined;
const filesOf = (ticketId: string) => getDb().prepare("SELECT * FROM print_files WHERE ticket_id = ?").all(ticketId) as PrintFile[];
const ticketExists = (id: string) => !!getDb().prepare("SELECT 1 FROM tickets WHERE id = ?").get(id);

/** Tells open pages that more than a status changed, so they read the ticket again. */
function changed(ticketId: string, fileId = "") {
  emitStatusUpdate({ ticketId, fileId, status: "queued", changed: true });
}

/**
 * The history first, so nothing is deleted uncounted. Then the rows: a file that outlives its row only
 * wastes space, the reverse breaks the order.
 */
async function removeTicket(id: string) {
  const files = filesOf(id);
  recordDocuments("ticket", id);
  getDb().prepare("DELETE FROM tickets WHERE id = ?").run(id); // documents and subscriptions cascade
  changed(id);
  for (const file of files) await deleteFile(file.file_path);
}

export const ticket = {
  async PATCH(request: Request, { params }: Params) {
    const { id } = await params;
    const body = (await request.json().catch(() => null)) as { clientName?: unknown } | null;
    const name = typeof body?.clientName === "string" ? body.clientName.trim() : "";
    if (!name || name.length > 100) return fail("Enter a name of up to 100 characters.", 400);
    if (!ticketExists(id)) return fail("Ticket not found.", 404);
    getDb().prepare("UPDATE tickets SET client_name = ? WHERE id = ?").run(name, id);
    changed(id);
    return ok({ clientName: name });
  },

  async DELETE(_request: Request, { params }: Params) {
    const { id } = await params;
    if (!ticketExists(id)) return fail("Ticket not found.", 404);
    await removeTicket(id);
    return ok();
  },
};

export const file = {
  async PATCH(request: Request, { params }: Params) {
    const { id } = await params;
    const option = (await request.json().catch(() => null)) as FileOptions | null;
    if (!option || typeof option !== "object") return fail("Invalid print settings.", 400);
    const wrong = printOptionsError(option);
    if (wrong) return fail(wrong === "pages" ? "Pages should look like 1-3, 5 or All." : "Invalid print settings.", 400);
    const before = findFile(id);
    if (!before) return fail("Print file not found.", 404);

    const pages = option.pages?.trim();
    getDb()
      .prepare("UPDATE print_files SET copies = ?, color_mode = ?, paper_size = ?, orientation = ?, double_sided = ?, pages = ? WHERE id = ?")
      .run(
        option.copies ?? before.copies,
        option.colorMode ?? before.color_mode,
        option.paperSize ?? before.paper_size,
        option.orientation ?? before.orientation,
        option.doubleSided === undefined ? before.double_sided : Number(option.doubleSided),
        pages === undefined ? before.pages : !pages || pages.toLowerCase() === "all" ? "All" : pages,
        id
      );
    changed(before.ticket_id, id);
    return ok({ file: findFile(id) });
  },

  /** Removing an order's last document removes the order. */
  async DELETE(_request: Request, { params }: Params) {
    const { id } = await params;
    const found = findFile(id);
    if (!found) return fail("Print file not found.", 404);
    if (filesOf(found.ticket_id).length === 1) {
      await removeTicket(found.ticket_id);
      return ok({ ticketRemoved: true });
    }
    recordDocuments("file", id);
    getDb().prepare("DELETE FROM print_files WHERE id = ?").run(id);
    changed(found.ticket_id, id);
    await deleteFile(found.file_path);
    return ok({ ticketRemoved: false });
  },
};

/** Orders with nothing left to print, last touched more than `days` ago. */
function finishedOrders(days: number) {
  return getDb()
    .prepare(
      `SELECT t.id, COALESCE(SUM(f.file_size), 0) AS bytes FROM tickets t LEFT JOIN print_files f ON f.ticket_id = t.id
       GROUP BY t.id
       HAVING COALESCE(SUM(f.status IN ('queued', 'printing')), 0) = 0 AND COALESCE(MAX(f.printed_at), t.created_at) <= ?`
    )
    .all(Date.now() - days * 86_400_000) as { id: string; bytes: number }[];
}

/** Rejects a missing number too: it must never mean "everything". */
function readDays(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("days");
  return raw && /^\d{1,4}$/.test(raw) ? Number(raw) : null;
}

/** The data privacy promise: nothing outlives RETENTION_DAYS, finished or not. */
export async function purgeExpired() {
  const old = getDb()
    .prepare("SELECT id FROM tickets WHERE created_at <= ?")
    .all(Date.now() - RETENTION_DAYS * 86_400_000) as { id: string }[];
  for (const { id } of old) await removeTicket(id);
  return old.length;
}

export const cleanup = {
  async GET(request: NextRequest) {
    const days = readDays(request);
    if (days === null) return fail("Missing days.", 400);
    const orders = finishedOrders(days);
    return NextResponse.json({ orders: orders.length, bytes: orders.reduce((sum, o) => sum + o.bytes, 0) });
  },

  async DELETE(request: NextRequest) {
    const days = readDays(request);
    if (days === null) return fail("Missing days.", 400);
    const orders = finishedOrders(days);
    for (const order of orders) await removeTicket(order.id);
    return ok({ orders: orders.length });
  },
};
