"use client";

import Link from "next/link";
import { ArrowLeft, RotateCw } from "lucide-react";
import { UnpluggedPrinter } from "@/shared/components/illustrations";
import { Button } from "@/shared/components/ui/button";
import { useI18n } from "@/shared/lib/i18n";
import { useShop } from "@/shared/lib/shop";
import { useShopList } from "./shop";

/** Shown in place of a page that needs the shop when the shop can't be reached. */
export function ShopOffline() {
  const { t } = useI18n();
  const shop = useShop();
  const name = useShopList().all.find((s) => s.id === shop.id)?.name;

  return (
    // Fills exactly what is left under the header, so a phone has nothing to scroll; it only scrolls
    // if the screen is too short to hold it at all.
    <div className="fixed inset-x-0 top-16 bottom-0 flex overflow-y-auto overscroll-none px-4" role="alert">
      <div className="m-auto max-w-md py-4 text-center">
        <UnpluggedPrinter className="mx-auto h-32 w-auto" />
        {name && <p className="mt-6 text-sm font-semibold text-muted-foreground">{name}</p>}
        <h1 className="mt-1 text-[22px] font-[650] tracking-[-0.02em] text-foreground">{t("shop_offline_title")}</h1>
        <p className="mx-auto mt-2 max-w-[40ch] text-[15px] leading-relaxed text-muted-foreground">{t("shop_offline_body")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {/* A full reload, so the page starts over exactly as a fresh visit would. */}
          <Button className="h-11" onClick={() => location.reload()}>
            <RotateCw data-icon="inline-start" aria-hidden="true" />
            {t("shop_reload")}
          </Button>
          <Button asChild variant="outline" className="h-11">
            <Link href="/">
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />
              {t("shop_all")}
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
