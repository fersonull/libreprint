"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { AlertTriangle, ArrowRight, Copy, ExternalLink } from "lucide-react";
import { EmptyState } from "@/shared/components/empty-state";
import { CounterBell, EmptyTray } from "@/shared/components/illustrations";
import { Stat } from "@/shared/components/stat";
import { Button } from "@/shared/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { useAdmin } from "./app";
import { READY_CAP } from "./data";
import { adminShopHref, copy, PageTitle, shopLink, Status } from "./shared";

// recharts is large; it loads after the page.
const QueueChart = dynamic(() => import("./chart").then((m) => m.QueueChart), { ssr: false, loading: () => <Skeleton className="h-[280px]" /> });

export function Overview() {
  const { published, live, updatedAt, requests } = useAdmin();
  const listed = published.filter((s) => !s.hidden);
  const figures = published.map((s) => ({ ...s, live: live[s.url] }));
  const online = listed.filter((s) => live[s.url]?.online).length;
  const offline = listed.filter((s) => live[s.url] && !live[s.url].online);
  const sum = (key: "waiting" | "printing" | "ready") => figures.reduce((n, s) => n + (s.live?.[key] ?? 0), 0);
  const capped = figures.some((s) => s.live?.ready === READY_CAP);
  const joins = requests.filter((r) => !r.remove).length;

  const warnings: string[] = [];
  if (published.length > 0 && listed.length === 0) warnings.push("Customers see no shops: every shop is hidden.");
  if (offline.length > 0) warnings.push(`Offline but still shown to customers: ${offline.map((s) => s.name).join(", ")}.`);

  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title="Overview"
        hint={updatedAt ? `Live figures, checked at ${new Date(updatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" })}` : "Live figures from each shop"}
      />

      {warnings.map((warning) => (
        <p key={warning} className="flex items-start gap-3 rounded-lg border border-paint/50 bg-card px-5 py-3 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-paint-ink" aria-hidden="true" />
          {warning}
        </p>
      ))}

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Shops online" value={`${online}/${listed.length}`} hint={`${published.length - listed.length} hidden`} dot="bg-paint" />
        <Stat label="Orders waiting" value={sum("waiting")} hint={`${sum("printing")} printing now`} dot="bg-muted-foreground" />
        <Stat label="Ready today" value={capped ? `${sum("ready")}+` : sum("ready")} hint="across online shops" dot="bg-paint" />
        <Stat label="Requests" value={requests.length} hint={`${joins} to list · ${requests.length - joins} to remove`} dot="bg-muted-foreground" />
      </dl>

      <Card>
        <CardHeader>
          <CardTitle>Orders by shop</CardTitle>
          <CardDescription>Each shop&apos;s public queue right now</CardDescription>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          {sum("waiting") + sum("printing") + sum("ready") > 0 ? (
            <QueueChart data={figures.map((s) => ({ name: s.name, waiting: s.live?.waiting ?? 0, printing: s.live?.printing ?? 0, ready: s.live?.ready ?? 0 }))} />
          ) : (
            <EmptyState art={EmptyTray} title="No orders right now" hint="Bars appear when an online shop has orders waiting, printing or ready." />
          )}
        </CardContent>
      </Card>

      <Card className="gap-0 pb-0">
        <CardHeader className="border-b [.border-b]:pb-4">
          <CardTitle>Shops</CardTitle>
          <CardAction>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/shops">
                Manage
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Link>
            </Button>
          </CardAction>
        </CardHeader>
        {published.length === 0 ? (
          <EmptyState art={CounterBell} title="No shops yet" hint="Add one under Shops, or approve a request." />
        ) : (
          <ul className="divide-y">
            {figures.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-6 py-3">
                <div className="min-w-0 flex-1 basis-40">
                  <p className="truncate text-sm font-medium">
                    <Link href={adminShopHref(s.id)} className="underline-offset-4 hover:underline">
                      {s.name}
                    </Link>
                    {s.hidden && <span className="font-normal text-muted-foreground"> · hidden</span>}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{s.area || "No area"}</p>
                </div>
                <Status live={s.live} />
                <span className="w-32 text-xs text-muted-foreground tabular-nums">
                  {s.live?.online ? `${s.live.waiting + s.live.printing} active · ${s.live.ready} ready` : "No figures"}
                </span>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="size-10" aria-label={`Copy link to ${s.name}`} title="Copy customer link" onClick={() => copy(shopLink(s.id))}>
                    <Copy aria-hidden="true" />
                  </Button>
                  <Button asChild variant="ghost" size="icon" className="size-10">
                    <a href={shopLink(s.id)} target="_blank" rel="noreferrer" aria-label={`Open ${s.name}`} title="Open shop page">
                      <ExternalLink aria-hidden="true" />
                    </a>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
