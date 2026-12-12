"use client";

import { RotateCw } from "lucide-react";
import { UnpluggedPrinter } from "@/shared/components/illustrations";
import { Button } from "@/shared/components/ui/button";
import { useI18n } from "@/shared/lib/i18n";

/** Shown in place of a page that needs the shop when the shop can't be reached. */
export function ShopOffline() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-md py-10 text-center sm:py-16" role="alert">
      <UnpluggedPrinter className="mx-auto h-32 w-auto" />
      <h1 className="mt-6 text-[22px] font-[650] tracking-[-0.02em] text-foreground">{t("shop_offline_title")}</h1>
      <p className="mx-auto mt-2 max-w-[40ch] text-[15px] leading-relaxed text-muted-foreground">{t("shop_offline_body")}</p>
      {/* A full reload, so the page starts over exactly as a fresh visit would. */}
      <Button className="mt-6 h-11" onClick={() => location.reload()}>
        <RotateCw data-icon="inline-start" aria-hidden="true" />
        {t("shop_reload")}
      </Button>
    </div>
  );
}
