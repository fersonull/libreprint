import { mkdirSync, writeFileSync } from "fs";
import path from "path";
import { getDb } from "@/shared/server/db";

/**
 * What is left of a document once it is deleted: enough for true totals, and nothing about who sent it
 * or what it was. No name, contact, file name or notes, ever: customers were told those are deleted.
 */

const recordsDir = () => path.join(process.cwd(), "data", "records");

type Row = { ordered_at: number; printed_at: number | null; ticket_code: string; status: string; copies: number; pages: string; color_mode: string; paper_size: string; double_sided: number };

const pad = (n: number) => String(n).padStart(2, "0");
const month = (ms: number) => `${new Date(ms).getFullYear()}-${pad(new Date(ms).getMonth() + 1)}`;
/** The shop's own clock, in a form a spreadsheet reads as a date. */
const stamp = (ms: number | null) => {
  if (!ms) return "";
  const d = new Date(ms);
  return `${month(ms)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Rewrites that month's file from the table, so a write that failed is made good by the next one. */
function writeMonthlyCsv(orderedAt: number) {
  const date = new Date(orderedAt);
  const from = new Date(date.getFullYear(), date.getMonth(), 1).getTime();
  const to = new Date(date.getFullYear(), date.getMonth() + 1, 1).getTime();
  const rows = getDb().prepare("SELECT * FROM print_records WHERE ordered_at >= ? AND ordered_at < ? ORDER BY ordered_at").all(from, to) as Row[];
  // Every value is a number, a date or one of a fixed set: nothing to quote or defuse.
  const lines = [
    "Ordered,Ticket,Printed,Status,Copies,Pages,Color,Paper,Sides",
    ...rows.map((r) =>
      [stamp(r.ordered_at), r.ticket_code, stamp(r.printed_at), r.status, r.copies, `"${r.pages}"`, r.color_mode === "color" ? "Color" : "B&W", r.paper_size, r.double_sided ? "Both sides" : "One side"].join(",")
    ),
  ];
  try {
    mkdirSync(recordsDir(), { recursive: true });
    writeFileSync(path.join(recordsDir(), `${month(orderedAt)}.csv`), lines.join("\r\n"));
  } catch (error) {
    // Open in Excel, most likely. The record is safe in the database.
    console.error("Couldn't write the monthly records file:", error);
  }
}

/** Call before deleting. Takes one document, or every document of a ticket; recording twice changes nothing. */
export function recordDocuments(of: "ticket" | "file", id: string) {
  const db = getDb();
  const where = of === "ticket" ? "f.ticket_id = ?" : "f.id = ?";
  db.prepare(
    `INSERT OR REPLACE INTO print_records (id, ticket_id, ticket_code, ordered_at, printed_at, status, copies, pages, color_mode, paper_size, double_sided)
     SELECT f.id, t.id, t.ticket_code, t.created_at, f.printed_at, CASE WHEN f.status = 'done' THEN 'done' ELSE 'cancelled' END,
       f.copies, f.pages, f.color_mode, f.paper_size, f.double_sided
     FROM print_files f JOIN tickets t ON t.id = f.ticket_id WHERE ${where}`
  ).run(id);
  const order = db.prepare(`SELECT t.created_at FROM print_files f JOIN tickets t ON t.id = f.ticket_id WHERE ${where} LIMIT 1`).get(id) as { created_at: number } | undefined;
  if (order) writeMonthlyCsv(order.created_at);
}
