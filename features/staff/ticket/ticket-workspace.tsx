"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type Ref } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, ExternalLink, Pencil, Printer, StickyNote, Trash2, XCircle } from "lucide-react";
import type { PrintFile, Ticket } from "@/shared/server/db";
import { useI18n } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { EditSettings } from "./edit-settings";
import { Card } from "@/shared/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert";
import { Spinner } from "@/shared/components/ui/spinner";
import { StatusBadge, type PrintStatus } from "@/shared/components/status-badge";
import { FileGlyph, FileName } from "@/shared/components/file-glyph";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
import { clockTime, plural, timeAgo } from "../format";

const fileUrl = (file: PrintFile) => `/api/files/${file.id}`;
/** 44px tall on phones, the default 36px from sm up. */
const TAP = "h-11 sm:h-9";
const noop = () => () => {};

/** Opens a tab and reports whether the browser allowed it. (noopener would make window.open always return null.) */
function openTab(url: string) {
  const win = window.open(url, "_blank");
  if (win) win.opener = null;
  return win !== null;
}

export function TicketWorkspace({ ticket, initialFiles }: { ticket: Ticket; initialFiles: PrintFile[] }) {
  const { t } = useI18n();
  const [files, setFiles] = useState(initialFiles);
  const [selectedId, setSelectedId] = useState(
    () => (initialFiles.find((f) => f.status === "queued" || f.status === "printing") ?? initialFiles[0])?.id
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ kind: "cancel" | "file"; id: string } | { kind: "order" } | null>(null);
  const [name, setName] = useState(ticket.client_name);
  const [draft, setDraft] = useState<string | null>(null);
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);

  // Live: another staff member or tab can change this ticket. The stream sends each status change;
  // a full reload on (re)connect catches anything missed while disconnected.
  useEffect(() => {
    const reload = async () => {
      const res = await fetch(`/api/tickets/${ticket.id}`).catch(() => null);
      // Deleted by someone else.
      if (res?.status === 404) return router.push("/staff/dashboard/print-desk");
      if (!res?.ok) return;
      const body = (await res.json()) as { ticket: Ticket; files: PrintFile[] };
      setName(body.ticket.client_name);
      setFiles(body.files);
    };
    const es = new EventSource(`/api/tickets/${ticket.id}/stream`);
    es.onopen = () => void reload();
    es.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.changed) return void reload();
      if (data.type !== "status-update") return;
      setFiles((prev) =>
        prev.map((f) => (f.id === data.fileId ? { ...f, status: data.status, printed_at: data.printedAt ?? f.printed_at } : f))
      );
    };
    return () => es.close();
  }, [ticket.id, router]);

  // Below lg the panel sits under the list, so bring it into view or the tap looks like it did nothing.
  const selectFile = (id: string) => {
    setSelectedId(id);
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panelRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  };

  const selected = files.find((f) => f.id === selectedId) ?? files[0];
  const printable = files.filter((f) => f.status !== "cancelled");
  const doneCount = printable.filter((f) => f.status === "done").length;
  const allDone = printable.length > 0 && doneCount === printable.length;
  const totalCopies = printable.reduce((n, f) => n + (f.copies || 1), 0);

  const setStatus = async (fileId: string, status: PrintStatus) => {
    setBusyId(fileId);
    setError(null);
    try {
      const res = await fetch(`/api/staff/files/${fileId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      const { file } = (await res.json()) as { file: PrintFile };
      setFiles((prev) => prev.map((f) => (f.id === fileId ? file : f)));
    } catch {
      setError("Could not update the document. Check the connection and try again.");
    } finally {
      setBusyId(null);
    }
  };

  /** Sends a change to the shop; answers with what went wrong, or null. */
  const change = async (url: string, method: "PATCH" | "DELETE", body?: object) => {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) }).catch(() => null);
    const answer = res && ((await res.json().catch(() => null)) as { error?: string; file?: PrintFile; clientName?: string; ticketRemoved?: boolean } | null);
    return { answer, problem: res?.ok ? null : (answer?.error ?? "That didn't work. Check the connection and try again.") };
  };

  const saveName = async () => {
    const { answer, problem } = await change(`/api/staff/tickets/${ticket.id}`, "PATCH", { clientName: draft });
    setError(problem);
    if (problem || !answer?.clientName) return;
    setName(answer.clientName);
    setDraft(null);
  };

  const saveSettings = async (fileId: string, changes: object) => {
    const { answer, problem } = await change(`/api/staff/files/${fileId}`, "PATCH", changes);
    if (answer?.file) setFiles((prev) => prev.map((f) => (f.id === fileId ? answer.file! : f)));
    return problem;
  };

  const remove = async (url: string, fileId?: string) => {
    setError(null);
    const { answer, problem } = await change(url, "DELETE");
    if (problem) return setError(problem);
    if (!fileId || answer?.ticketRemoved) {
      router.push("/staff/dashboard/print-desk");
      return router.refresh();
    }
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const openAndPrint = (file: PrintFile) => {
    if (!openTab(fileUrl(file))) return setError("The browser blocked the new tab. Allow pop-ups for this site and try again.");
    if (file.status === "queued") void setStatus(file.id, "printing");
  };

  // Browsers allow one new tab per click, so after the first, any blocked tab is reported rather than silently lost.
  const openAll = () => {
    const blocked = printable.filter((f) => !openTab(fileUrl(f))).length;
    setError(blocked ? `The browser blocked ${plural(blocked, "tab")}. Allow pop-ups for this site, then press Open all again.` : null);
  };

  // Cancelled documents stay cancelled; everything else is finished.
  const markAllDone = async () => {
    for (const file of files) {
      if (file.status === "queued" || file.status === "printing") await setStatus(file.id, "done");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-center gap-3">
            <h1 className="font-mono text-3xl font-bold tracking-tight">{ticket.ticket_code}</h1>
            {allDone && <StatusBadge status="done" />}
          </div>
          <p className="text-sm text-pretty break-words text-muted-foreground">
            <span className="font-medium text-foreground">{name}</span>
            {ticket.contact && <>{" · "}<span className="text-foreground">{ticket.contact}</span></>}
            {" · "}submitted {clockTime(ticket.created_at)} ({timeAgo(ticket.created_at)} ago)
            {" · "}
            {plural(printable.length, "document")}, {plural(totalCopies, "copy", "copies")}
          </p>
          {draft !== null && (
            <form
              className="flex max-w-md flex-wrap items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void saveName();
              }}
            >
              <Input aria-label="Customer name" autoFocus required maxLength={100} value={draft} onChange={(e) => setDraft(e.target.value)} className="min-w-40 flex-1" />
              <Button type="submit" className={TAP}>
                Save
              </Button>
              <Button type="button" variant="ghost" className={TAP} onClick={() => setDraft(null)}>
                Cancel
              </Button>
            </form>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button variant="ghost" className={TAP} onClick={() => setDraft(name)}>
            <Pencil data-icon="inline-start" aria-hidden="true" />
            Edit name
          </Button>
          <Button variant="ghost" className={cn(TAP, "text-muted-foreground hover:text-destructive")} onClick={() => setConfirm({ kind: "order" })}>
            <Trash2 data-icon="inline-start" aria-hidden="true" />
            Delete order
          </Button>
          {printable.length > 1 && (
            <Button variant="outline" className={TAP} onClick={openAll}>
              <ExternalLink data-icon="inline-start" aria-hidden="true" />
              {t("open_all")}
            </Button>
          )}
          {!allDone && printable.length > 0 && (
            <Button className={TAP} onClick={markAllDone} disabled={busyId !== null}>
              <CheckCheck data-icon="inline-start" aria-hidden="true" />
              {t("mark_all_done")}
            </Button>
          )}
        </div>
      </header>

      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
          <span>
            {doneCount} of {printable.length} printed
          </span>
          {allDone && <span>Ready for pickup</span>}
        </div>
        <div
          role="progressbar"
          aria-label="Documents printed"
          aria-valuemin={0}
          aria-valuemax={printable.length}
          aria-valuenow={doneCount}
          className="h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-paint transition-[width] duration-500"
            style={{ width: `${printable.length ? (doneCount / printable.length) * 100 : 0}%` }}
          />
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="gap-0 py-0 lg:sticky lg:top-20">
          <h2 className="border-b px-4 py-3 text-sm font-medium">Documents</h2>
          <ul className="flex flex-col p-2" aria-label="Documents">
            {files.map((file) => {
              const isSelected = file.id === selected?.id;
              return (
                <li key={file.id}>
                  <button
                    type="button"
                    onClick={() => selectFile(file.id)}
                    aria-current={isSelected ? "true" : undefined}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-md px-2 py-2 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                      isSelected ? "bg-muted" : "hover:bg-muted/50",
                      file.status === "cancelled" && "opacity-60"
                    )}
                  >
                    <FileGlyph fileName={file.file_name} />
                    <span className="min-w-0 flex-1">
                      <FileName name={file.file_name} className="text-sm font-medium" />
                    </span>
                    {busyId === file.id ? <Spinner className="size-4" /> : <StatusDot status={file.status} />}
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        {selected && (
          <DocumentPanel
            key={selected.id}
            ref={panelRef}
            file={selected}
            busy={busyId === selected.id}
            onPrint={() => openAndPrint(selected)}
            onStatus={(s) => setStatus(selected.id, s)}
            onCancel={() => setConfirm({ kind: "cancel", id: selected.id })}
            onSave={(changes) => saveSettings(selected.id, changes)}
            onDelete={() => setConfirm({ kind: "file", id: selected.id })}
          />
        )}
      </div>

      <ConfirmDialog
        isOpen={confirm !== null}
        title={confirm?.kind === "order" ? "Delete this order?" : confirm?.kind === "file" ? "Delete this document?" : t("confirm_cancel_title")}
        message={
          confirm?.kind === "order"
            ? `${ticket.ticket_code} and its documents are removed for good.`
            : confirm?.kind === "file"
              ? files.length === 1
                ? "It is the only document, so the whole order is removed for good."
                : "The file is removed from this computer for good."
              : t("confirm_cancel_msg")
        }
        confirmLabel={confirm && confirm.kind !== "cancel" ? "Delete" : t("confirm_cancel_action")}
        cancelLabel={t("keep_btn")}
        onConfirm={async () => {
          const what = confirm;
          setConfirm(null);
          if (what?.kind === "cancel") await setStatus(what.id, "cancelled");
          else if (what?.kind === "file") await remove(`/api/staff/files/${what.id}`, what.id);
          else if (what) await remove(`/api/staff/tickets/${ticket.id}`);
        }}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}

function StatusDot({ status }: { status: PrintStatus }) {
  const tone = {
    queued: "bg-muted-foreground",
    printing: "bg-paint animate-pulse-subtle",
    done: "bg-paint",
    cancelled: "bg-destructive",
  }[status];
  return (
    <span className="flex shrink-0 items-center" title={status}>
      <span className={cn("size-2 rounded-full", tone)} aria-hidden="true" />
      <span className="sr-only">{status}</span>
    </span>
  );
}

function DocumentPanel({
  ref,
  file,
  busy,
  onPrint,
  onStatus,
  onCancel,
  onSave,
  onDelete,
}: {
  ref: Ref<HTMLDivElement>;
  file: PrintFile;
  busy: boolean;
  onPrint: () => void;
  onStatus: (s: PrintStatus) => void;
  onCancel: () => void;
  onSave: (changes: object) => Promise<string | null>;
  onDelete: () => void;
}) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const url = fileUrl(file);
  const name = file.file_name.toLowerCase();
  const isPdf = file.file_type === "application/pdf" || name.endsWith(".pdf");
  const isImage = file.file_type.startsWith("image/") || /\.(png|jpe?g)$/.test(name);
  const active = file.status === "queued" || file.status === "printing";
  // Most phone browsers cannot show a PDF inside the page; there the Open button is the way in.
  const inlinePdf = useSyncExternalStore(noop, () => navigator.pdfViewerEnabled !== false, () => true);

  const specs = [
    ["Paper", file.paper_size || "A4"],
    ["Orientation", file.orientation === "landscape" ? "Landscape" : "Portrait"],
    ["Color", file.color_mode === "color" ? "Color" : "Black & white"],
    ["Sides", file.double_sided ? "Back-to-back" : "Single-sided"],
    ["Copies", String(file.copies || 1)],
    ["Pages", file.pages || "All"],
  ];

  return (
    <Card ref={ref} className="scroll-mt-20 gap-0 py-0">
      <div className="flex flex-col gap-3 border-b p-4 sm:p-5 2xl:flex-row 2xl:items-center 2xl:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <FileName name={file.file_name} className="text-base font-semibold" />
          <StatusBadge status={file.status} size="sm" />
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {busy && <Spinner className="size-4 text-muted-foreground" />}
          <Button variant="ghost" onClick={onDelete} disabled={busy} className={cn(TAP, "text-muted-foreground hover:text-destructive")}>
            <Trash2 data-icon="inline-start" aria-hidden="true" />
            Delete
          </Button>
          <Button variant="ghost" onClick={() => setEditing(true)} disabled={editing} className={cn(TAP, "text-muted-foreground")}>
            <Pencil data-icon="inline-start" aria-hidden="true" />
            Edit settings
          </Button>
          {active && (
            <Button variant="ghost" onClick={onCancel} disabled={busy} className={cn(TAP, "text-muted-foreground hover:text-destructive")}>
              <XCircle data-icon="inline-start" aria-hidden="true" />
              {t("cancel_btn")}
            </Button>
          )}
          {file.status === "queued" && (
            <Button className={TAP} onClick={onPrint} disabled={busy}>
              <Printer data-icon="inline-start" aria-hidden="true" />
              {t("open_and_print")}
            </Button>
          )}
          {file.status === "printing" && (
            <>
              <Button variant="outline" className={TAP} onClick={onPrint}>
                <ExternalLink data-icon="inline-start" aria-hidden="true" />
                Open again
              </Button>
              <Button className={TAP} onClick={() => onStatus("done")} disabled={busy}>
                <CheckCheck data-icon="inline-start" aria-hidden="true" />
                {t("mark_done")}
              </Button>
            </>
          )}
          {!active && (
            <Button variant="outline" className={TAP} onClick={onPrint}>
              <ExternalLink data-icon="inline-start" aria-hidden="true" />
              Open
            </Button>
          )}
        </div>
      </div>

      {editing ? (
        <EditSettings file={file} onSave={onSave} onClose={() => setEditing(false)} />
      ) : (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-b p-4 sm:grid-cols-3 sm:p-5 xl:grid-cols-6">
          {specs.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-sm font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {file.notes && (
        <div className="border-b p-4 sm:p-5">
          <Alert className="bg-field">
            <StickyNote aria-hidden="true" className="text-paint-ink" />
            <AlertTitle>Customer note</AlertTitle>
            <AlertDescription className="text-foreground">{file.notes}</AlertDescription>
          </Alert>
        </div>
      )}

      <div className="bg-muted/40 p-2 sm:p-4">
        {isPdf && inlinePdf ? (
          <iframe src={`${url}#toolbar=1`} title={`Preview of ${file.file_name}`} className="h-[70vh] min-h-[420px] w-full rounded-md border bg-background" />
        ) : isImage ? (
          <div className="flex max-h-[70vh] items-center justify-center overflow-auto rounded-md border bg-background p-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- private upload served by an auth route */}
            <img src={url} alt={file.file_name} className="max-h-[66vh] object-contain" />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-md border bg-background px-6 py-16 text-center">
            <FileGlyph fileName={file.file_name} className="scale-150" />
            <p className="mt-2 text-sm font-medium">{isPdf ? "This browser can't preview PDFs here" : "No preview for this file type"}</p>
            <p className="max-w-xs text-xs text-muted-foreground">{isPdf ? "Open it in its own tab and print from there." : "Open it in its own tab and print from the browser or Word."}</p>
          </div>
        )}
      </div>
    </Card>
  );
}
