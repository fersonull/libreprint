"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FileUp, MapPin, RotateCw, Search, Settings, X } from "lucide-react";
import { EmptyState } from "@/shared/components/empty-state";
import { UnpluggedPrinter } from "@/shared/components/illustrations";
import { InstallCta } from "@/shared/components/install-cta";
import { LibrePrintLogo } from "@/shared/components/logo";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { useI18n } from "@/shared/lib/i18n";
import { clearSharedFiles, peekSharedFiles, stripSharedQuery } from "@/shared/lib/shared-files";
import { cn } from "@/shared/lib/utils";
import { PullToRefresh } from "../pull-to-refresh";
import { refreshShops, useLastShop, useNewShops, useOnline, useShopList } from "../shop";
import type { ShopEntry } from "../shop-list";
import type { Shop } from "@/shared/lib/shop";

function ShopRow({
  name,
  area,
  shop,
  lastUsed,
  ready,
  index,
}: ShopEntry & { shop: Shop; lastUsed: boolean; ready: boolean; index: number }) {
  const { t } = useI18n();
  const { online, inLine, recheck } = useOnline(shop, true);

  return (
    // Hidden until the device's last shop is known, so the rows are not seen changing places.
    <li
      style={ready ? { animationDelay: `${Math.min(index, 6) * 40}ms` } : undefined}
      className={cn(
        "group/shop relative flex flex-wrap items-center gap-3.5 rounded-2xl bg-card px-4 py-4 sm:px-5 sm:py-5",
        !ready && "animate-pulse *:invisible motion-reduce:animate-none",
        ready && "animate-in fade-in slide-in-from-bottom-1 duration-200 fill-mode-both motion-reduce:animate-none",
        ready &&
          online &&
          "transition-[background-color,transform] duration-150 ease-out active:scale-[0.985] motion-reduce:transition-none motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[color-mix(in_oklch,var(--card),var(--foreground)_3.5%)]",
        ready && online && lastUsed && "ring-1 ring-inset ring-paint/45",
        ready && online === false && "opacity-80"
      )}
    >
      {/* A fixed basis, so the text never decides whether the button drops to its own line. */}
      <div className="min-w-0 flex-1 basis-36">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h2 className="text-[16px] leading-snug font-semibold break-words text-foreground">{name}</h2>
          {lastUsed && (
            <span className="inline-flex shrink-0 items-center rounded-full bg-paint/20 px-2 py-0.5 text-[11px] font-semibold text-paint-ink">
              {t("shop_last")}
            </span>
          )}
        </div>
        {area && (
          <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{area}</span>
          </p>
        )}
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground tabular-nums" role="status">
          <span
            className={cn(
              "size-2 shrink-0 rounded-full",
              online === null && "animate-pulse-subtle bg-muted-foreground/45",
              online === true && "bg-paint ring-[3px] ring-paint/20",
              online === false && "border-[1.5px] border-muted-foreground/60"
            )}
            aria-hidden="true"
          />
          <span>{t(online === null ? "shop_checking" : online ? "shop_online" : "shop_offline")}</span>
          {online && inLine !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span>{inLine === 0 ? t("shop_no_wait") : t("shop_in_line").replace("{n}", String(inLine))}</span>
            </>
          )}
        </p>
      </div>
      {/* As wide as the longer of the two buttons in any state, so the answer arriving moves nothing. */}
      <div className="grid shrink-0 *:col-start-1 *:row-start-1">
        <Button asChild className="invisible h-11">
          <span aria-hidden="true">
            {t("shop_send")}
            <ArrowRight data-icon="inline-end" />
          </span>
        </Button>
        <Button asChild className="invisible h-11">
          <span aria-hidden="true">
            <RotateCw data-icon="inline-start" />
            {t("shop_retry")}
          </span>
        </Button>
        {online === null && <Skeleton className="h-11 rounded-full" />}
        {online && (
          <Button asChild className="h-11 w-full">
            <Link href={shop.uploadHref} aria-label={`${t("shop_send")}: ${name}`} className="after:absolute after:inset-0 after:rounded-2xl">
              {t("shop_send")}
              <ArrowRight
                data-icon="inline-end"
                aria-hidden="true"
                className="transition-transform duration-150 ease-out motion-reduce:transition-none [@media(hover:hover)]:group-hover/shop:translate-x-0.5"
              />
            </Link>
          </Button>
        )}
        {online === false && (
          <Button type="button" variant="outline" className="relative z-10 h-11 w-full" onClick={recheck}>
            <RotateCw data-icon="inline-start" aria-hidden="true" />
            {t("shop_retry")}
          </Button>
        )}
      </div>
    </li>
  );
}

export function HomeView() {
  const { t } = useI18n();
  const last = useLastShop();
  useNewShops();
  const { visible, asked } = useShopList();
  const [query, setQuery] = useState("");
  const [sharedFiles, setSharedFiles] = useState<File[]>([]);
  const shops = [...visible].sort((a, b) => Number(b.id === last) - Number(a.id === last));
  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? shops.filter((s) => s.name.toLowerCase().includes(needle) || s.area.toLowerCase().includes(needle))
    : shops;

  useEffect(() => {
    const sync = () => {
      if (document.visibilityState !== "visible") return;
      void peekSharedFiles().then(setSharedFiles);
      stripSharedQuery();
    };
    sync();
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <div className="min-h-dvh text-foreground">
      <PullToRefresh />
      <header className="sticky top-0 z-40 w-full bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-2xl items-center justify-between px-4 sm:px-6">
          <LibrePrintLogo size={26} />
          <Link
            href="/settings"
            aria-label={t("settings_title")}
            title={t("settings_title")}
            className="inline-flex size-10 items-center justify-center rounded-full bg-field text-foreground transition-opacity duration-150 hover:opacity-85"
          >
            <Settings className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl px-4 pt-6 pb-12 sm:px-6 sm:pt-10">
        <div className="mb-6 sm:mb-7">
          <h1 className="text-[26px] leading-[1.15] font-[650] tracking-[-0.025em] text-balance text-foreground sm:text-[30px]">
            {t("shop_choose")}
          </h1>
          <p className="mt-1.5 text-sm text-pretty text-muted-foreground">{t("shop_subtitle")}</p>
          <Link
            href="/how-to"
            className="mt-2 inline-block py-1 text-sm text-muted-foreground underline underline-offset-4 transition-colors duration-150 hover:text-foreground"
          >
            {t("howto_new")}
          </Link>
        </div>

        {sharedFiles.length > 0 && (
          <aside
            aria-label={
              sharedFiles.length === 1
                ? t("share_ready_one")
                : t("share_ready_other").replace("{n}", String(sharedFiles.length))
            }
            className="mb-4 flex items-center gap-3 rounded-2xl bg-card py-3 pr-2 pl-4 ring-1 ring-inset ring-paint/45"
          >
            <FileUp className="size-5 shrink-0 text-paint-ink" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">
                {sharedFiles.length === 1
                  ? t("share_ready_one")
                  : t("share_ready_other").replace("{n}", String(sharedFiles.length))}
              </p>
              <p className="text-[13px] text-pretty text-muted-foreground">{t("share_pick_shop")}</p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-10 shrink-0 text-muted-foreground"
              aria-label={t("share_dismiss")}
              onClick={() => {
                setSharedFiles([]);
                void clearSharedFiles();
              }}
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </aside>
        )}

        {shops.length >= 5 && (
          <div className="relative mb-4">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("shop_search")}
              aria-label={t("shop_search")}
              className="h-11 rounded-full bg-field pr-10 pl-10 text-sm"
            />
            {query && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setQuery("")}
                aria-label={t("shop_clear_search")}
                className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        )}

        {shops.length === 0 && asked && (
          <EmptyState
            art={UnpluggedPrinter}
            title={t("shop_none")}
            hint={t("shop_none_hint")}
            className="rounded-2xl bg-card py-14"
          >
            <Button type="button" variant="outline" className="h-11" onClick={refreshShops}>
              <RotateCw data-icon="inline-start" aria-hidden="true" />
              {t("shop_retry")}
            </Button>
          </EmptyState>
        )}

        {shops.length > 0 && filtered.length === 0 && (
          <EmptyState title={t("shop_no_matches")} className="rounded-2xl bg-card py-12">
            <Button type="button" variant="outline" className="h-11" onClick={() => setQuery("")}>
              {t("shop_clear_search")}
            </Button>
          </EmptyState>
        )}

        {filtered.length > 0 && (
          <ul className="flex flex-col gap-3">
            {filtered.map((entry, index) => (
              <ShopRow key={entry.id} {...entry} lastUsed={entry.id === last} ready={last !== undefined} index={index} />
            ))}
          </ul>
        )}

        <InstallCta dismissible className="mt-6" />
      </main>
    </div>
  );
}
