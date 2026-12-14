"use client";

// One shop's panel: only what anyone can already see, plus the list entry to edit. Orders, names and
// documents stay on the shop's computer.
import type { ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Copy, ExternalLink, Trash2 } from "lucide-react";
import { EmptyState } from "@/shared/components/empty-state";
import { CounterBell, EmptyTray } from "@/shared/components/illustrations";
import { Stat } from "@/shared/components/stat";
import { StatusBadge } from "@/shared/components/status-badge";
import { toast } from "@/shared/components/toast";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Switch } from "@/shared/components/ui/switch";
import type { ShopEntry } from "../shop-list";
import { useAdmin, type Row } from "./app";
import { READY_CAP, type Live, type Order } from "./data";
import { RequestCard } from "./requests";
import { copy, PageTitle, shopLink, Status } from "./shared";
import { Field } from "./shops";

type Shop = { row: Row; saved: ShopEntry; now: Live | undefined };

/** The shop named in ?id=, or why there is nothing to show. */
function WithShop({ children }: { children: (shop: Shop) => ReactNode }) {
  const id = useSearchParams().get("id");
  const { rows, published, live } = useAdmin();
  const saved = published.find((s) => s.id === id);
  const row = rows.find((r) => r.id && r.id === id);
  if (saved && row) return <div className="flex flex-col gap-6">{children({ row, saved, now: live[saved.url] })}</div>;
  return (
    <EmptyState art={CounterBell} title={saved ? "Removed" : "No such shop"} hint={saved ? "Save to delete it for good." : "It may have been deleted."} className="rounded-xl bg-card">
      <Button asChild variant="outline" size="sm">
        <Link href="/admin/shops">All shops</Link>
      </Button>
    </EmptyState>
  );
}

const hintFor = (shop: ShopEntry) => (shop.hidden ? "Hidden from the list. Saved links still work." : shop.area || "Shown to customers");

function Overview({ saved, now }: Shop) {
  const { requests } = useAdmin();
  const link = shopLink(saved.id);
  const figure = (n: number | undefined) => (now?.online ? (n ?? 0) : "–");

  return (
    <>
      <PageTitle title={saved.name} hint={hintFor(saved)}>
        <Status live={now} />
      </PageTitle>

      {requests.filter((r) => r.url === saved.url).map((request) => (
        <RequestCard key={request.url} request={request} />
      ))}

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Waiting" value={figure(now?.waiting)} dot="bg-muted-foreground" />
        <Stat label="Printing" value={figure(now?.printing)} dot="bg-paint" />
        <Stat label="Ready today" value={now?.online && now.ready === READY_CAP ? `${now.ready}+` : figure(now?.ready)} dot="bg-paint" />
        <Stat label="Response" value={now?.online ? `${now.ms} ms` : "–"} dot="bg-muted-foreground" />
      </dl>

      <Card>
        <CardHeader>
          <CardTitle>Customer link</CardTitle>
          <CardDescription>Opens this shop&apos;s upload page</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="rounded-lg bg-field px-3 py-2 text-sm break-all">{link}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => copy(link)}>
              <Copy data-icon="inline-start" aria-hidden="true" />
              Copy
            </Button>
            <Button asChild variant="outline" size="sm">
              <a href={link} target="_blank" rel="noreferrer">
                <ExternalLink data-icon="inline-start" aria-hidden="true" />
                Open
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

function Orders({ title, orders, more = 0 }: { title: string; orders: Order[]; more?: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {orders.length === 0 ? (
          <p className="text-muted-foreground">None.</p>
        ) : (
          <ul className="divide-y">
            {orders.map((order, i) => (
              // Codes are partly hidden, so two can look the same.
              <li key={`${order.code}-${i}`} className="flex items-center justify-between gap-3 py-2">
                <span className="font-mono text-sm font-semibold">{order.code}</span>
                <StatusBadge status={order.status} size="sm" />
              </li>
            ))}
          </ul>
        )}
        {more > 0 && <p className="text-xs text-muted-foreground">and {more} more</p>}
      </CardContent>
    </Card>
  );
}

function Queue({ saved, now }: Shop) {
  return (
    <>
      <PageTitle title="Queue" hint="What anyone can see. Names and documents stay at the shop.">
        <Button asChild variant="ghost" size="sm">
          <a href={`/queue?shop=${encodeURIComponent(saved.id)}`} target="_blank" rel="noreferrer">
            <ExternalLink data-icon="inline-start" aria-hidden="true" />
            Public queue
          </a>
        </Button>
      </PageTitle>
      {!now ? (
        <p className="text-sm text-muted-foreground">Checking the shop…</p>
      ) : !now.online ? (
        <EmptyState art={EmptyTray} title="Shop is offline" hint="Its queue shows when it is back." className="rounded-xl bg-card" />
      ) : now.queue.length + now.done.length === 0 ? (
        <EmptyState art={EmptyTray} title="No orders right now" hint="New orders appear here on their own." className="rounded-xl bg-card" />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Orders title="In line" orders={now.queue} more={now.waiting + now.printing - now.queue.length} />
          <Orders title="Ready today" orders={now.done} />
        </div>
      )}
    </>
  );
}

function ShopSettings({ row }: Shop) {
  const { busy, patch, askDelete } = useAdmin();

  return (
    <>
      <PageTitle title="Settings" hint="Changes reach customers after you save." />
      <fieldset disabled={busy} className="flex max-w-2xl min-w-0 flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Shop name" value={row.name} maxLength={60} required onChange={(e) => patch(row.key, { name: e.target.value })} />
              <Field label="Town or area" value={row.area} maxLength={60} onChange={(e) => patch(row.key, { area: e.target.value })} />
            </div>
            <Field label="Address" type="url" value={row.url} required placeholder="https://name.shares.zrok.io" onChange={(e) => patch(row.key, { url: e.target.value })} />
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <label className="flex items-center justify-between gap-4">
              <span>
                <span className="block text-base font-medium">Show to customers</span>
                <span className="block text-muted-foreground">Off takes it out of the shop list. Saved links still work.</span>
              </span>
              <Switch
                checked={!row.hidden}
                disabled={busy}
                onCheckedChange={(shown) => {
                  patch(row.key, { hidden: !shown });
                  toast(`${row.name} will be ${shown ? "shown" : "hidden"} once you save.`);
                }}
              />
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Delete shop</CardTitle>
            <CardDescription>{row.hidden ? "Old tickets and installed apps will only show the shop list." : "Turn off “Show to customers” first."}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button type="button" variant="destructive" size="sm" className="self-start" disabled={!row.hidden} onClick={() => askDelete(row)}>
              <Trash2 data-icon="inline-start" aria-hidden="true" />
              Delete shop
            </Button>
          </CardContent>
        </Card>
      </fieldset>
    </>
  );
}

export const ShopOverviewPage = () => <WithShop>{(shop) => <Overview {...shop} />}</WithShop>;
export const ShopQueuePage = () => <WithShop>{(shop) => <Queue {...shop} />}</WithShop>;
export const ShopSettingsPage = () => <WithShop>{(shop) => <ShopSettings {...shop} />}</WithShop>;
