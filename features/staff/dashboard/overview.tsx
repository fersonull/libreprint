"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import dynamic from "next/dynamic";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { StatusBadge } from "@/shared/components/status-badge";
import { EmptyState } from "@/shared/components/empty-state";
import { EmptyTray, FoundStub } from "@/shared/components/illustrations";
import type { getOverview, TicketSummary } from "../queries";
import { LiveRefresh } from "@/shared/components/live-refresh";
import { plural, timeAgo, when } from "../format";
import { DocumentNames } from "../document-names";
import { Skeleton } from "@/shared/components/ui/skeleton";

// recharts is ~150 KB gzipped; loading it after the page lets the first sign-in land without waiting for it.
const DailyChart = dynamic(() => import("./daily-chart").then((m) => m.DailyChart), {
  ssr: false,
  loading: () => <Skeleton className="h-[280px]" />,
});

type OverviewData = ReturnType<typeof getOverview>;

function Stat({
  label,
  value,
  hint,
  dot,
}: {
  label: string;
  value: number;
  hint?: string;
  dot: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-card px-5 py-4">
      <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />
        {label}
      </dt>
      <dd className="font-mono text-3xl font-semibold tracking-tight tabular-nums">
        {value}
      </dd>
      {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
    </div>
  );
}

function TicketRow({
  ticket,
  meta,
}: {
  ticket: TicketSummary;
  meta: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={`/staff/dashboard/${ticket.id}`}
        className="flex items-center gap-3 px-6 py-3 transition-colors outline-none hover:bg-muted/50 focus-visible:bg-muted/50"
      >
        <span className="w-20 shrink-0 font-mono text-sm font-semibold">
          {ticket.ticket_code}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">
            {ticket.client_name}
          </span>
          <DocumentNames names={ticket.file_names} className="text-xs text-muted-foreground" />
        </span>
        {meta}
      </Link>
    </li>
  );
}

export function Overview({ data }: { data: OverviewData }) {
  const today = new Date().toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[22px] font-[650] tracking-[-0.02em]">Overview</h1>
          <p className="text-sm text-muted-foreground">{today}</p>
        </div>
        <LiveRefresh />
      </header>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Waiting"
          value={data.queued}
          hint={`documents across ${plural(data.active_tickets, "ticket")}`}
          dot="bg-muted-foreground"
        />
        <Stat
          label="Printing now"
          value={data.printing}
          dot="bg-paint"
        />
        <Stat
          label="Finished today"
          value={data.done_today}
          hint={`documents · ${plural(data.copies_today, "copy", "copies")}`}
          dot="bg-paint"
        />
        <Stat
          label="Tickets today"
          value={data.tickets_today}
          dot="bg-muted-foreground"
        />
      </dl>

      <Card>
        <CardHeader>
          <CardTitle>Tickets per day</CardTitle>
          <CardDescription>Last seven days</CardDescription>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          {data.daily.some((day) => day.tickets > 0) ? (
            <DailyChart daily={data.daily} />
          ) : (
            <EmptyState title="No tickets in the last seven days" hint="The chart fills in as customers send documents." />
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="gap-0 pb-0">
          <CardHeader className="border-b [.border-b]:pb-4">
            <CardTitle>Up next</CardTitle>
            <CardAction>
              <Button asChild variant="ghost" size="sm">
                <Link href="/staff/dashboard/print-desk">
                  Print desk
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          {data.upNext.length === 0 ? (
            <EmptyState art={EmptyTray} title="Nothing waiting" hint="New orders appear here on their own." />
          ) : (
            <ul className="divide-y">
              {data.upNext.map((ticket) => (
                <TicketRow
                  key={ticket.id}
                  ticket={ticket}
                  meta={
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <StatusBadge status={ticket.status} size="sm" />
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {timeAgo(ticket.created_at)}
                      </span>
                    </span>
                  }
                />
              ))}
            </ul>
          )}
        </Card>

        <Card className="gap-0 pb-0">
          <CardHeader className="border-b [.border-b]:pb-4">
            <CardTitle>Recently finished</CardTitle>
            <CardAction>
              <Button asChild variant="ghost" size="sm">
                <Link href="/staff/dashboard/transactions?filter=done">
                  All
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          {data.recentlyDone.length === 0 ? (
            <EmptyState art={FoundStub} title="No finished tickets yet" hint="Orders land here once their documents are printed." />
          ) : (
            <ul className="divide-y">
              {data.recentlyDone.map((ticket) => (
                <TicketRow
                  key={ticket.id}
                  ticket={ticket}
                  meta={
                    <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                      <CheckCircle2
                        className="size-3.5 text-paint-ink"
                        aria-hidden="true"
                      />
                      {ticket.finished_at ? when(ticket.finished_at) : "—"}
                    </span>
                  }
                />
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
