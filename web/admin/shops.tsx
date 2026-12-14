"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Copy, Download, ExternalLink, Eye, EyeOff, LayoutGrid, List, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { EmptyState } from "@/shared/components/empty-state";
import { CounterBell } from "@/shared/components/illustrations";
import { SegmentedToggle } from "@/shared/components/segmented-toggle";
import { toast } from "@/shared/components/toast";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useAdmin, type Row } from "./app";
import { adminShopHref, copy, PageTitle, shopLink, Status } from "./shared";

type Filter = "all" | "online" | "offline" | "hidden";
type View = "grid" | "list";
const VIEW = "libreprint:admin-view";

function savedView(): View {
  try {
    return localStorage.getItem(VIEW) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

function Field({ label, ...input }: { label: string } & React.ComponentProps<typeof Input>) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted-foreground">
      {label}
      {/* Or the typed text takes the label's grey. */}
      <Input {...input} className="font-normal text-foreground" />
    </label>
  );
}

export function ShopCard({ row, place, count, sortable, view }: { row: Row; place: number; count: number; sortable: boolean; view: View }) {
  const { live, busy, patch, move, drop, askDelete, published } = useAdmin();
  const saved = published.find((s) => s.id === row.id);
  const now = saved ? live[saved.url] : undefined;
  const hide = row.hidden ? "Show to customers" : "Hide from customers";
  // A shop not saved yet has to be typed in, so it starts open.
  const [open, setOpen] = useState(!row.id);
  const line = view === "list";
  const editing = !line || open;

  return (
    <fieldset className={`flex min-w-0 flex-col gap-3 rounded-xl bg-card px-5 ${line ? "py-3" : "py-4"}`} disabled={busy}>
      <legend className="sr-only">{row.name || "New shop"}</legend>
      <div className={`flex justify-between gap-3 ${line ? "flex-wrap items-center" : "items-start"}`}>
        <div className={`min-w-0 ${line ? "flex-1 basis-40" : ""}`}>
          <p className="text-[15px] font-semibold break-words">
            {saved ? (
              <Link href={adminShopHref(saved.id)} className="underline-offset-4 hover:underline">
                {row.name || "New shop"}
              </Link>
            ) : (
              row.name || "New shop"
            )}
            {row.hidden && <span className="font-normal text-muted-foreground"> · hidden</span>}
          </p>
          {line && row.area && <p className="truncate text-xs text-muted-foreground">{row.area}</p>}
          {saved ? <Status live={now} /> : <p className="text-[13px] text-muted-foreground">Not saved yet</p>}
        </div>
        {line && now?.online && (
          <p className="text-xs text-muted-foreground tabular-nums">
            {now.waiting} waiting · {now.printing} printing · {now.ready} ready
          </p>
        )}
        <div className="ml-auto flex shrink-0 flex-wrap justify-end">
          {line && (
            <>
              <Button type="button" variant="ghost" size="icon" className="size-10" aria-label="Edit" title="Edit" aria-expanded={open} onClick={() => setOpen(!open)}>
                <Pencil aria-hidden="true" />
              </Button>
              {saved && (
                <>
                  <Button type="button" variant="ghost" size="icon" className="size-10" aria-label="Copy link" title="Copy link" onClick={() => copy(shopLink(saved.id))}>
                    <Copy aria-hidden="true" />
                  </Button>
                  <Button asChild variant="ghost" size="icon" className="size-10">
                    <a href={shopLink(saved.id)} target="_blank" rel="noreferrer" aria-label="Open shop page" title="Open shop page">
                      <ExternalLink aria-hidden="true" />
                    </a>
                  </Button>
                </>
              )}
            </>
          )}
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

      {!line && now?.online && (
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

      {editing && (
        <div className={`grid gap-3 sm:grid-cols-2 ${line ? "xl:grid-cols-[1fr_1fr_2fr]" : ""}`}>
          <Field label="Shop name" value={row.name} maxLength={60} required onChange={(e) => patch(row.key, { name: e.target.value })} />
          <Field label="Town or area" value={row.area} maxLength={60} onChange={(e) => patch(row.key, { area: e.target.value })} />
          <div className={line ? "sm:col-span-2 xl:col-span-1" : "sm:col-span-2"}>
            <Field label="Address" type="url" value={row.url} required placeholder="https://name.shares.zrok.io" onChange={(e) => patch(row.key, { url: e.target.value })} />
          </div>
        </div>
      )}

      {!line && saved && (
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
  const [view, setView] = useState<View>(savedView);
  const choose = (next: View) => {
    setView(next);
    try {
      localStorage.setItem(VIEW, next);
    } catch {
      // Storage blocked: the choice just isn't remembered.
    }
  };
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

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative lg:flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">Search shops</span>
          <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, area or address" className="pl-10" />
        </label>
        <SegmentedToggle<Filter>
          label="Show"
          className="lg:w-80"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All" },
            { value: "online", label: "Online" },
            { value: "offline", label: "Offline" },
            { value: "hidden", label: "Hidden" },
          ]}
        />
        <SegmentedToggle<View>
          label="Layout"
          className="lg:w-44"
          value={view}
          onChange={choose}
          options={[
            { value: "grid", label: "Grid", icon: LayoutGrid },
            { value: "list", label: "List", icon: List },
          ]}
        />
      </div>

      {shown.length === 0 ? (
        <EmptyState art={CounterBell} title={rows.length ? "No shops match" : "No shops yet"} hint={rows.length ? "Try another search or filter." : "Add one, or approve a request."} className="rounded-xl bg-card" />
      ) : (
        <div className={`grid gap-3 ${view === "grid" ? "xl:grid-cols-2" : ""}`}>
          {shown.map((row) => (
            <ShopCard key={row.key} view={view} row={row} place={rows.indexOf(row)} count={rows.length} sortable={filter === "all" && !query} />
          ))}
        </div>
      )}
    </div>
  );
}
