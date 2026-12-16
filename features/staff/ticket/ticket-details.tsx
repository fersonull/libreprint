"use client";

import { useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { Check, Copy, Info } from "lucide-react";
import type { Ticket } from "@/shared/server/db";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
import { clockTime, dateTime, plural, timeAgo } from "../format";

type Props = { ticket: Ticket; name: string; documents: number; copies: number; printed: number };

// The clipboard only exists on https and localhost; a shop PC on its Wi-Fi address has none.
const noop = () => () => {};
const canCopy = () => typeof navigator !== "undefined" && !!navigator.clipboard;

const sameDay = (ms: number) => new Date(ms).toDateString() === new Date().toDateString();

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-medium break-words text-foreground">{children}</dd>
    </>
  );
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  const available = useSyncExternalStore(noop, canCopy, () => false);
  if (!available) return null;
  return (
    <button
      type="button"
      aria-label="Copy contact"
      title="Copy"
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        });
      }}
      className="ml-1.5 inline-grid size-7 translate-y-1.5 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      {done ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
    </button>
  );
}

/**
 * Who the ticket is for, in one short line. Everything else (how to reach them, exactly when, the
 * counts) opens from it: on hover with a mouse, on tap or Enter otherwise.
 */
export function TicketDetails({ ticket, name, documents, copies, printed }: Props) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const byHover = useRef(false);
  const pinned = useRef(false);

  // Only a mouse hovers; a finger's "enter" is part of its tap, which Popover already handles.
  const schedule = (event: PointerEvent, on: boolean) => {
    if (event.pointerType !== "mouse" || (!on && pinned.current)) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      byHover.current = on;
      setOpen(on);
    }, on ? 120 : 180);
  };
  const enter = (event: PointerEvent) => schedule(event, true);
  const leave = (event: PointerEvent) => schedule(event, false);

  const when = ticket.created_at;
  return (
    <Popover
      open={open}
      // Only a click, a key or Escape get here; hover sets `open` itself.
      onOpenChange={(next) => {
        byHover.current = false;
        pinned.current = false;
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          onPointerEnter={enter}
          onPointerLeave={leave}
          onClick={(event) => {
            clearTimeout(timer.current);
            // Clicking what hover just opened keeps it open, instead of toggling it shut.
            if (open && byHover.current && !pinned.current) {
              pinned.current = true;
              event.preventDefault();
            }
          }}
          aria-label={`Ticket details for ${name}`}
          className="group -ml-2 flex max-w-full min-w-0 items-center gap-2 rounded-full px-2 py-1 text-left transition-colors outline-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paint-ink data-[state=open]:bg-muted"
        >
          <span className="truncate text-base font-semibold text-foreground">{name}</span>
          <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
            {plural(documents, "doc")} · {plural(copies, "copy", "copies")} · {sameDay(when) ? clockTime(when) : dateTime(when)}
          </span>
          <Info className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        onPointerEnter={enter}
        onPointerLeave={leave}
        // Hovering should not pull the keyboard focus out of the page; keyboard users still get it.
        onOpenAutoFocus={(event) => byHover.current && event.preventDefault()}
        aria-label="Ticket details"
      >
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2.5 text-sm">
          <Row label="Customer">{name}</Row>
          <Row label="Contact">
            {ticket.contact ? (
              <>
                {ticket.contact}
                <CopyButton text={ticket.contact} />
              </>
            ) : (
              <span className="font-normal text-muted-foreground">Not given</span>
            )}
          </Row>
          <Row label="Submitted">
            {dateTime(when)}
            <span className="block text-xs font-normal text-muted-foreground">{timeAgo(when)} ago</span>
          </Row>
          <Row label="Documents">
            {plural(documents, "document")}, {plural(copies, "copy", "copies")}
          </Row>
          <Row label="Printed">
            {printed} of {documents}
          </Row>
        </dl>
      </PopoverContent>
    </Popover>
  );
}
