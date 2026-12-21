"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { EmptyState } from "@/shared/components/empty-state";
import { FoundStub, MissingStub } from "@/shared/components/illustrations";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { StatusBadge, type PrintStatus } from "@/shared/components/status-badge";
import type { TicketSummary } from "../queries";
import { Pager } from "@/shared/components/pager";
import { TicketFilters } from "../ticket-filters";
import { dateTime } from "../format";
import { CleanupDialog } from "./cleanup-dialog";

export function TransactionsTable({
  list,
  counts,
  filter,
  sort,
}: {
  list: { rows: TicketSummary[]; total: number; page: number; pageCount: number; pageSize: number };
  counts: Record<PrintStatus, number>;
  filter: string;
  sort: string;
}) {
  const params = useSearchParams();
  const searching = Boolean(params.get("q"));
  const exportParams = new URLSearchParams(params);
  exportParams.delete("page");
  const exportHref = `/api/staff/transactions/export${exportParams.size ? `?${exportParams}` : ""}`;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-[22px] font-[650] tracking-[-0.02em]">Transactions</h1>
        <p className="text-sm text-pretty text-muted-foreground">
          Deleted orders stay listed without names or files. Monthly copies are in data\records, inside the libreprint folder.
        </p>
      </header>

      <TicketFilters
        tabs={[
          { value: "all", label: "All", count: counts.queued + counts.printing + counts.done + counts.cancelled },
          { value: "queued", label: "Queued", count: counts.queued },
          { value: "printing", label: "Printing", count: counts.printing },
          { value: "done", label: "Completed", count: counts.done },
          { value: "cancelled", label: "Cancelled", count: counts.cancelled },
        ]}
        filter={filter}
        defaultFilter="all"
        sorts={[
          { value: "newest", label: "Newest first" },
          { value: "oldest", label: "Oldest first" },
          { value: "client", label: "Client name" },
          { value: "files", label: "Most documents" },
        ]}
        sort={sort}
        defaultSort="newest"
        searchPlaceholder="Search ticket or client"
      >
        <Button asChild variant="outline" className="h-11">
          <a href={exportHref} download>
            <Download data-icon="inline-start" aria-hidden="true" />
            Export CSV
          </a>
        </Button>
        <CleanupDialog />
      </TicketFilters>

      <Card className="gap-0 py-0">
        {list.rows.length === 0 ? (
          <EmptyState
            art={searching ? MissingStub : FoundStub}
            title={searching ? "No transactions match your search" : filter === "all" ? "No transactions yet" : "Nothing in this tab"}
            hint={searching ? "Check the spelling, or search by ticket code." : "Orders are recorded here as customers send them."}
            className="py-14"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4 sm:pl-6">Ticket</TableHead>
                <TableHead>Client</TableHead>
                <TableHead className="hidden sm:table-cell">Submitted</TableHead>
                <TableHead className="hidden md:table-cell text-right">Docs</TableHead>
                <TableHead className="pr-4 sm:pr-6">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="pl-4 sm:pl-6">
                      {row.deleted ? (
                        <span className="font-mono font-semibold text-muted-foreground">{row.ticket_code}</span>
                      ) : (
                        <Link href={`/staff/dashboard/${row.id}`} className="font-mono font-semibold hover:underline underline-offset-4">
                          {row.ticket_code}
                        </Link>
                      )}
                    </TableCell>
                    <TableCell className="max-w-56 truncate">{row.deleted ? <span className="text-muted-foreground">Deleted</span> : row.client_name}</TableCell>
                    <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">{dateTime(row.created_at)}</TableCell>
                    <TableCell className="hidden text-right font-mono tabular-nums md:table-cell">{row.file_count}</TableCell>
                    <TableCell className="pr-4 sm:pr-6">
                      <StatusBadge status={row.status} size="sm" />
                    </TableCell>
                  </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {list.total > 0 && <Pager page={list.page} pageCount={list.pageCount} total={list.total} pageSize={list.pageSize} sizes />}
    </div>
  );
}
