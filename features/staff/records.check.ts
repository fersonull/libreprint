// Writes to ./data, so it refuses to run unless that folder is empty of orders. Use a copy of the project:
// bun --conditions=react-server run features/staff/records.check.ts
import { readdirSync, readFileSync } from "fs";
import { getDb } from "@/shared/server/db";
import { RETENTION_DAYS } from "@/features/upload/limits";
import { file, purgeExpired, ticket } from "./api/manage-data";
import { countTicketsByStatus, getOverview, listTickets } from "./queries";
import { recordDocuments } from "./records";

const db = getDb();
const count = (table: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
if (count("tickets") || count("print_records")) throw new Error("This database has orders: run it in a copy with an empty data folder.");

const DAY = 86_400_000;
const order = (id: string, age: number, statuses: string[]) => {
  const at = Date.now() - age * DAY;
  db.prepare("INSERT INTO tickets (id, ticket_code, client_name, contact, created_at) VALUES (?, ?, 'Secret Name', '09170000000', ?)").run(id, `PQ-${id}`, at);
  statuses.forEach((status, i) =>
    db.prepare("INSERT INTO print_files (id, ticket_id, file_name, file_path, file_type, file_size, copies, status, created_at, printed_at) VALUES (?, ?, 'secret.pdf', ?, 'application/pdf', 1, 2, ?, ?, ?)")
      .run(`${id}-${i}`, id, `${id}-${i}.pdf`, status, at, status === "done" ? at : null)
  );
};
const params = (id: string) => ({ params: Promise.resolve({ id }) });
const request = new Request("http://check.local");
const history = () => listTickets({ history: true, pageSize: null, sort: "oldest" }).rows;

order("old", RETENTION_DAYS + 1, ["done", "queued"]);
order("new", 1, ["done", "done"]);
const before = { counts: countTicketsByStatus(true), week: getOverview().daily.map((d) => d.tickets) };

// A delete that stopped after recording must not count twice.
recordDocuments("ticket", "old");
recordDocuments("ticket", "old");
console.assert(history().length === 2 && history()[0].file_count === 2 && history()[0].copies === 4, "recorded but not yet deleted counts once", history());

console.assert((await purgeExpired()) === 1, "one order expired");
let [old] = history();
console.assert(old.deleted === 1 && old.file_count === 2 && old.copies === 4 && old.done_count === 1 && old.status === "done", "the purged order keeps its totals", old);
console.assert(old.client_name === "" && old.file_names === "", "without name or file names", old);
console.assert(listTickets({ pageSize: null }).total === 1, "the print desk holds live orders only");
console.assert(JSON.stringify(getOverview().daily.map((d) => d.tickets)) === JSON.stringify(before.week), "the chart is unchanged", before.week, getOverview().daily);
console.assert(countTicketsByStatus(true).done === 2, "a purged order with a printed document is done", before.counts, countTicketsByStatus(true));

await file.DELETE(request, params("new-0"));
const partly = history()[1];
console.assert(partly.deleted === 0 && partly.file_count === 2 && partly.copies === 4 && partly.client_name === "Secret Name", "one deleted document: still one order", partly);
await ticket.DELETE(request, params("new"));
[, old] = history();
console.assert(history().length === 2 && old.deleted === 1 && old.copies === 4 && count("tickets") === 0, "a staff delete is recorded too", history());

const kept = JSON.stringify(db.prepare("SELECT * FROM print_records").all()) + readdirSync("data/records").map((f) => readFileSync(`data/records/${f}`, "utf8")).join();
console.assert(!/Secret|secret|0917/.test(kept), "nothing personal is kept", kept);
console.assert(count("print_records") === 4 && /PQ-old/.test(kept) && /PQ-new/.test(kept), "every document is in the table and a monthly file");

console.log("records check done", readdirSync("data/records"));
