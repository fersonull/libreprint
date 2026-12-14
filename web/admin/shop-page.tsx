"use client";

// One shop: only what anyone can already see, plus the list entry to edit. Orders, names and documents
// stay on the shop's computer.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Copy, ExternalLink } from "lucide-react";
import { EmptyState } from "@/shared/components/empty-state";
import { CounterBell, EmptyTray } from "@/shared/components/illustrations";
import { StatusBadge } from "@/shared/components/status-badge";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { useAdmin } from "./app";
import type { Order } from "./data";
import { RequestCard } from "./requests";
import { copy, PageTitle, shopLink } from "./shared";
import { ShopCard } from "./shops";

function Orders({ title, orders, more = 0 }: { title: string; orders: Order[]; more?: number }) {
  if (orders.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-[13px] font-semibold text-muted-foreground">{title}</h3>
      <ul className="divide-y">
        {orders.map((order, i) => (
          // Codes are partly hidden, so two can look the same.
          <li key={`${order.code}-${i}`} className="flex items-center justify-between gap-3 py-2">
            <span className="font-mono text-sm font-semibold">{order.code}</span>
            <StatusBadge status={order.status} size="sm" />
          </li>
        ))}
      </ul>
      {more > 0 && <p className="text-xs text-muted-foreground">and {more} more</p>}
    </div>
  );
}

export function ShopPage() {
  const id = useSearchParams().get("id");
  const { rows, published, live, requests } = useAdmin();
  const row = rows.find((r) => r.id && r.id === id);
  const saved = published.find((s) => s.id === id);

  const back = (
    <Button asChild variant="ghost" size="sm">
      <Link href="/admin/shops">
        <ArrowLeft data-icon="inline-start" aria-hidden="true" />
        All shops
      </Link>
    </Button>
  );

  if (!row || !saved) {
    return <EmptyState art={CounterBell} title="No such shop" hint="It may have been deleted." className="rounded-xl bg-card">{back}</EmptyState>;
  }

  const now = live[saved.url];
  const link = shopLink(saved.id);
  const asking = requests.filter((r) => r.url === saved.url);

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={saved.name} hint={saved.hidden ? "Hidden from the list. Saved links still work." : saved.area || "Shown to customers"}>
        {back}
      </PageTitle>

      {asking.map((request) => (
        <RequestCard key={request.url} request={request} />
      ))}

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-6">
          <ShopCard key={row.key} row={row} place={0} count={1} sortable={false} view="grid" />

          <Card>
            <CardHeader>
              <CardTitle>Customer link</CardTitle>
              <CardDescription>Opens this shop&apos;s upload page</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="rounded-lg bg-field px-3 py-2 text-sm break-all">{link}</p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => copy(link)}>
                  <Copy data-icon="inline-start" aria-hidden="true" />
                  Copy
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a href={`/queue?shop=${encodeURIComponent(saved.id)}`} target="_blank" rel="noreferrer">
                    <ExternalLink data-icon="inline-start" aria-hidden="true" />
                    Public queue
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Queue now</CardTitle>
            <CardDescription>What anyone can see. Names and documents stay at the shop.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {!now ? (
              <p className="text-sm text-muted-foreground">Checking the shop…</p>
            ) : !now.online ? (
              <EmptyState art={EmptyTray} title="Shop is offline" hint="Its queue shows when it is back." />
            ) : now.queue.length + now.done.length === 0 ? (
              <EmptyState art={EmptyTray} title="No orders right now" hint="New orders appear here on their own." />
            ) : (
              <>
                <Orders title="In line" orders={now.queue} more={now.waiting + now.printing - now.queue.length} />
                <Orders title="Ready today" orders={now.done} />
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
