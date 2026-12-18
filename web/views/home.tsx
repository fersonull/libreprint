"use client";

import Link from "next/link";
import { ArrowRight, Settings } from "lucide-react";
import { EmptyState } from "@/shared/components/empty-state";
import { UnpluggedPrinter } from "@/shared/components/illustrations";
import { LibrePrintLogo } from "@/shared/components/logo";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { useI18n } from "@/shared/lib/i18n";
import { PullToRefresh } from "../pull-to-refresh";
import { useLastShop, useNewShops, useOnline, useShopList } from "../shop";
import type { ShopEntry } from "../shop-list";
import type { Shop } from "@/shared/lib/shop";

function ShopRow({ name, area, shop, lastUsed, ready }: ShopEntry & { shop: Shop; lastUsed: boolean; ready: boolean }) {
  const { t } = useI18n();
  const { online, recheck } = useOnline(shop, true);

  return (
    // Hidden until the device's last shop is known, so the rows are not seen changing places.
    <li className={`flex flex-wrap items-center gap-3 rounded-xl bg-card px-5 py-4 ${ready ? "" : "animate-pulse *:invisible motion-reduce:animate-none"}`}>
      {/* A fixed basis, so the text never decides whether the button drops to its own line. */}
      <div className="min-w-0 flex-1 basis-28">
        <h2 className="text-[15px] font-semibold break-words text-foreground">{name}</h2>
        {/* Beside the area, not the status, whose width changes while the shop is being checked. */}
        {(area || lastUsed) && <p className="text-[13px] text-muted-foreground">{[area, lastUsed && t("shop_last")].filter(Boolean).join(" · ")}</p>}
        <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-muted-foreground" role="status">
          <span className={`size-2.5 rounded-full ${online ? "bg-paint" : "border-2 border-muted-foreground"}`} aria-hidden="true" />
          {t(online === null ? "shop_checking" : online ? "shop_online" : "shop_offline")}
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
          <span aria-hidden="true">{t("shop_retry")}</span>
        </Button>
        {online === null && <Skeleton className="h-11 rounded-full" />}
        {online && (
          <Button asChild className="h-11 w-full">
            <Link href={shop.uploadHref} aria-label={`${t("shop_send")}: ${name}`}>
              {t("shop_send")}
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Link>
          </Button>
        )}
        {online === false && (
          <Button variant="outline" className="h-11 w-full" onClick={recheck}>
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
  const shops = [...visible].sort((a, b) => Number(b.id === last) - Number(a.id === last));

  return (
    <div className="mx-auto min-h-dvh w-full max-w-2xl px-4 pb-12 text-foreground sm:px-6">
      <PullToRefresh />
      <header className="flex h-16 items-center justify-between">
        <LibrePrintLogo size={26} />
        <div className="flex items-center gap-1.5">
          <Button asChild variant="ghost" className="h-10 px-3 text-sm font-semibold text-muted-foreground hover:text-foreground">
            <Link href="/about">{t("about_nav")}</Link>
          </Button>
          <Button asChild variant="ghost" size="icon" className="size-10">
            <Link href="/settings" aria-label={t("settings_title")} title={t("settings_title")}>
              <Settings aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </header>
      <main className="pt-8">
        <h1 className="mb-6 text-[22px] font-[650] tracking-[-0.02em]">{t("shop_choose")}</h1>
        {shops.length === 0 && asked && <EmptyState art={UnpluggedPrinter} title={t("shop_none")} className="rounded-xl bg-card py-14" />}
        <ul className="flex flex-col gap-3">
          {shops.map((entry) => (
            <ShopRow key={entry.id} {...entry} lastUsed={entry.id === last} ready={last !== undefined} />
          ))}
        </ul>
        <div className="mt-8 border-t border-border pt-5">
          <Link
            href="/about#shop-owners"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            {t("about_home_owner_cta")}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </main>
    </div>
  );
}
