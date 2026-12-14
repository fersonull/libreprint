"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { StatusBadge, type PrintStatus } from "@/shared/components/status-badge";
import { useSearchParams } from "next/navigation";
import { EmptyState } from "@/shared/components/empty-state";
import { EmptyTray, MissingStub } from "@/shared/components/illustrations";
import type { TicketSummary } from "../queries";
import { LiveRefresh } from "@/shared/components/live-refresh";
import { Pager } from "@/shared/components/pager";
import { TicketFilters } from "../ticket-filters";
import { DocumentNames } from "../document-names";
import { clockTime, timeAgo } from "../format";

interface DeskProps {
  list: { rows: TicketSummary[]; total: number; page: number; pageCount: number; pageSize: number };
  counts: Record<PrintStatus, number>;
  filter: string;
  sort: string;
}

export function PrintDesk({ list, counts, filter, sort }: DeskProps) {
  const { t } = useI18n();
  const searching = Boolean(useSearchParams().get("q"));
  const [emptyTitle, emptyHint] = searching
    ? [t("no_search_results"), "Check the spelling, or search by ticket code."]
    : filter === "done"
      ? ["No finished orders yet", "Orders land here once their documents are printed."]
      : [filter === "printing" ? "Nothing is printing" : filter === "all" ? "No orders yet" : t("empty_queue_title"), "New orders appear here on their own."];
  const tabs = [
    { value: "active", label: "To print", count: counts.queued + counts.printing },
    { value: "queued", label: t("queued_tab"), count: counts.queued },
    { value: "printing", label: t("printing_tab"), count: counts.printing },
    { value: "done", label: t("completed_tab"), count: counts.done },
    { value: "all", label: "All" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <h1 className="text-[22px] font-[650] tracking-[-0.02em]">Print desk</h1>
        <LiveRefresh />
      </header>

      <TicketFilters
        tabs={tabs}
        filter={filter}
        defaultFilter="active"
        sorts={[
          { value: "oldest", label: "Oldest first" },
          { value: "newest", label: "Newest first" },
        ]}
        sort={sort}
        defaultSort="oldest"
        searchPlaceholder={t("search_placeholder")}
      />

      <Card className="gap-0 py-0">
        {list.rows.length === 0 ? (
          <EmptyState art={searching ? MissingStub : EmptyTray} title={emptyTitle} hint={emptyHint} className="py-14" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4 sm:pl-6">Ticket</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="hidden md:table-cell">Documents</TableHead>
                <TableHead className="hidden sm:table-cell">Waiting</TableHead>
                <TableHead className="hidden lg:table-cell">Status</TableHead>
                <TableHead className="pr-4 text-right sm:pr-6">
                  <span className="sr-only">Action</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.rows.map((row) => {
                const href = `/staff/dashboard/${row.id}`;
                const waiting = row.status === "queued" || row.status === "printing";
                return (
                  <TableRow key={row.id} className="group">
                    <TableCell className="pl-4 sm:pl-6">
                      <Link href={href} className="text-[15px] font-semibold tracking-tight hover:underline underline-offset-4">
                        {row.ticket_code}
                      </Link>
                      <div className="mt-1 lg:hidden">
                        <StatusBadge status={row.status} size="sm" />
                      </div>
                    </TableCell>
                    <TableCell className="max-w-56">
                      <p className="truncate font-medium">{row.client_name}</p>
                      <DocumentNames names={row.file_names} className="max-w-28 text-xs text-muted-foreground sm:max-w-56 md:hidden" />
                    </TableCell>
                    <TableCell className="hidden max-w-72 md:table-cell">
                      <DocumentNames names={row.file_names} className="max-w-60 text-sm xl:max-w-72" />
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap sm:table-cell">
                      <p className={cn("text-sm tabular-nums", waiting && "font-medium")}>
                        {waiting ? timeAgo(row.created_at) : "—"}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">{clockTime(row.created_at)}</p>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <StatusBadge status={row.status} size="sm" />
                    </TableCell>
                    <TableCell className="pr-4 text-right sm:pr-6">
                      <Button asChild size="sm" variant={row.status === "queued" ? "default" : "outline"}>
                        <Link href={href}>
                          {row.status === "queued" ? "Print" : "Open"}
                          <ArrowRight data-icon="inline-end" aria-hidden="true" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {list.total > 0 && <Pager page={list.page} pageCount={list.pageCount} total={list.total} pageSize={list.pageSize} sizes />}
    </div>
  );
}
