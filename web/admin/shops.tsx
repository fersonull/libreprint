"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Download, ExternalLink, Eye, EyeOff, Plus, Search, Trash2 } from "lucide-react";
import { EmptyState } from "@/shared/components/empty-state";
import { CounterBell } from "@/shared/components/illustrations";
import { SegmentedToggle } from "@/shared/components/segmented-toggle";
import { toast } from "@/shared/components/toast";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useAdmin, type Row } from "./app";
import { copy, PageTitle, shopLink, Status } from "./shared";

type Filter = "all" | "online" | "offline" | "hidden";

function Field({ label, ...input }: { label: string } & React.ComponentProps<typeof Input>) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted-foreground">
      {label}
      {/* Or the typed text takes the label's grey. */}
      <Input {...input} className="font-normal text-foreground" />
    </label>
  );
}

function ShopCard({ row, place, count, sortable }: { row: Row; place: number; count: number; sortable: boolean }) {
  const { live, busy, patch, move, drop, askDelete, published } = useAdmin();
  const saved = published.find((s) => s.id === row.id);
  const now = saved ? live[saved.url] : undefined;
  const hide = row.hidden ? "Show to customers" : "Hide from customers";

  return (
    <fieldset className="flex min-w-0 flex-col gap-3 rounded-xl bg-card px-5 py-4" disabled={busy}>
      <legend className="sr-only">{row.name || "New shop"}</legend>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold break-words">
            {row.name || "New shop"}
            {row.hidden && <span className="font-normal text-muted-foreground"> · hidden</span>}
          </p>
          {saved ? <Status live={now} /> : <p className="text-[13px] text-muted-foreground">Not saved yet</p>}
        </div>
        <div className="flex shrink-0 flex-wrap justify-end">
          {sortable && (
            <>
              <Button type="button" variant="ghost" size="icon" className="size-10" aria-label="Move up" title="Move up" disabled={place === 0} onClick={() => move(row.key, -1)}>
                <ArrowUp aria-hidden="true" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="size-10" aria-label="Move down" title="Move down" disabled={place === count - 1} onClick={() => move(row.key, 1)}>
                <ArrowDown aria-hidden="true" />
              </Button>
            </>
          )}
          {row.id ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-10"
              aria-label={hide}
              title={hide}
              onClick={() => {
                patch(row.key, { hidden: !row.hidden });
                toast(`${row.name} will be ${row.hidden ? "shown" : "hidden"} once you save.`);
              }}
            >
              {row.hidden ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </Button>
          ) : (
            <Button type="button" variant="ghost" size="icon" className="size-10" aria-label="Remove new shop" title="Remove new shop" onClick={() => drop(row.key)}>
              <Trash2 aria-hidden="true" />
            </Button>
          )}
          {row.id && row.hidden ? (
            <Button type="button" variant="ghost" size="icon" className="size-10 text-destructive" aria-label="Delete shop" title="Delete shop" onClick={() => askDelete(row)}>
              <Trash2 aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </div>

      {now?.online && (
        <dl className="grid grid-cols-3 gap-2 text-center">
          {(
            [
              ["Waiting", now.waiting],
              ["Printing", now.printing],
              ["Ready today", now.ready],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-lg bg-field px-2 py-2">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="font-mono text-lg font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Shop name" value={row.name} maxLength={60} required onChange={(e) => patch(row.key, { name: e.target.value })} />
        <Field label="Town or area" value={row.area} maxLength={60} onChange={(e) => patch(row.key, { area: e.target.value })} />
      </div>
      <Field label="Address" type="url" value={row.url} required placeholder="https://name.shares.zrok.io" onChange={(e) => patch(row.key, { url: e.target.value })} />

      {saved && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => copy(shopLink(saved.id))}>
            <Copy data-icon="inline-start" aria-hidden="true" />
            Copy link
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={shopLink(saved.id)} target="_blank" rel="noreferrer">
              <ExternalLink data-icon="inline-start" aria-hidden="true" />
              Open
            </a>
          </Button>
        </div>
      )}
    </fieldset>
  );
}

export function Shops() {
  const { rows, published, live, add } = useAdmin();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();

  const shown = rows.filter((row) => {
    // A shop still being typed stays in sight whatever is searched for.
    if (!row.id) return true;
    if (query && !`${row.name} ${row.area} ${row.url}`.toLowerCase().includes(query)) return false;
    if (filter === "all") return true;
    if (filter === "hidden") return !!row.hidden;
    const now = live[published.find((s) => s.id === row.id)?.url ?? ""];
    return !!now && now.online === (filter === "online");
  });

  const addShop = () => {
    setFilter("all");
    setSearch("");
    add();
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(published, null, 2)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: "libreprint-shops.json" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Downloaded the saved shop list.", "success");
  };

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Shops" hint={`${published.length} saved. Customers see them in this order.`}>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={download}>
            <Download data-icon="inline-start" aria-hidden="true" />
            Backup
          </Button>
          <Button type="button" onClick={addShop}>
            <Plus data-icon="inline-start" aria-hidden="true" />
            Add shop
          </Button>
        </div>
      </PageTitle>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">Search shops</span>
          <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, area or address" className="pl-10" />
        </label>
        <SegmentedToggle<Filter>
          label="Show"
          className="sm:w-96"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All" },
            { value: "online", label: "Online" },
            { value: "offline", label: "Offline" },
            { value: "hidden", label: "Hidden" },
          ]}
        />
      </div>

      {shown.length === 0 ? (
        <EmptyState art={CounterBell} title={rows.length ? "No shops match" : "No shops yet"} hint={rows.length ? "Try another search or filter." : "Add one, or approve a request."} className="rounded-xl bg-card" />
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {shown.map((row) => (
            <ShopCard key={row.key} row={row} place={rows.indexOf(row)} count={rows.length} sortable={filter === "all" && !query} />
          ))}
        </div>
      )}
    </div>
  );
}
