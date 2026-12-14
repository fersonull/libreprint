"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useI18n } from "@/shared/lib/i18n";
import { useShopList } from "./shop";

/** Which shop the customer is sending to, and the way back to the list. */
export function ShopBar({ id }: { id: string }) {
  const { t } = useI18n();
  const entry = useShopList().all.find((s) => s.id === id);
  if (!entry) return null;

  return (
    <div className="mb-6 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold break-words text-foreground">{entry.name}</p>
        {entry.area && <p className="text-[13px] text-muted-foreground">{entry.area}</p>}
      </div>
      <Button asChild variant="outline" className="h-11 shrink-0">
        <Link href="/">
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          {t("shop_all")}
        </Link>
      </Button>
    </div>
  );
}
