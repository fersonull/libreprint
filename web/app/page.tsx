"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Settings } from "lucide-react";
import { LibrePrintLogo } from "@/shared/components/logo";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { useI18n } from "@/shared/lib/i18n";
import { ALL_SHOPS, useOnline } from "../shop";

function ShopRow({ name, area, shop }: (typeof ALL_SHOPS)[number]) {
  const { t } = useI18n();
  const router = useRouter();
  const { online, recheck } = useOnline(shop);

  // With one shop there is nothing to choose.
  useEffect(() => {
    if (online && ALL_SHOPS.length === 1) router.replace(shop.uploadHref);
  }, [online, shop, router]);

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-card px-5 py-4">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold break-words text-foreground">{name}</h2>
        {area && <p className="text-[13px] text-muted-foreground">{area}</p>}
        <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-muted-foreground" role="status">
          <span className={`size-2.5 rounded-full ${online ? "bg-paint" : "border-2 border-muted-foreground"}`} aria-hidden="true" />
          {t(online === null ? "shop_checking" : online ? "shop_online" : "shop_offline")}
        </p>
      </div>
      {online === null && <Skeleton className="h-11 w-36 rounded-full" />}
      {online && (
        <Button asChild className="h-11">
          <Link href={shop.uploadHref} aria-label={`${t("shop_send")}: ${name}`}>
            {t("shop_send")}
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      )}
      {online === false && (
        <Button variant="outline" className="h-11" onClick={recheck}>
          {t("shop_retry")}
        </Button>
      )}
    </li>
  );
}

export default function Page() {
  const { t } = useI18n();

  return (
    <div className="mx-auto min-h-screen w-full max-w-2xl px-4 pb-12 text-foreground sm:px-6">
      <header className="flex h-16 items-center justify-between">
        <LibrePrintLogo size={26} />
        <Button asChild variant="ghost" size="icon" className="size-10">
          <Link href="/settings" aria-label={t("settings_title")} title={t("settings_title")}>
            <Settings aria-hidden="true" />
          </Link>
        </Button>
      </header>
      <main className="pt-8">
        <h1 className="mb-6 text-[22px] font-[650] tracking-[-0.02em]">{t("shop_choose")}</h1>
        <ul className="flex flex-col gap-3">
          {ALL_SHOPS.map((entry) => (
            <ShopRow key={entry.id} {...entry} />
          ))}
        </ul>
      </main>
    </div>
  );
}
