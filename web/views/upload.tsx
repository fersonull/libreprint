"use client";

import { useEffect } from "react";
import { FindTicketForm } from "@/features/ticket";
import { UploadPage } from "@/features/upload";
import { Navbar } from "@/shared/components/navbar";
import { UploadSkeleton } from "@/shared/components/skeletons";
import type { Shop } from "@/shared/lib/shop";
import { ShopOffline } from "../offline";
import { ForShop, rememberShop, useOnline } from "../shop";
import { ShopBar } from "../shop-bar";

function Upload({ shop }: { shop: Shop }) {
  const { online } = useOnline(shop);
  useEffect(() => {
    if (online) rememberShop(shop.id);
  }, [online, shop.id]);
  if (online) return <UploadPage before={<ShopBar id={shop.id} />} after={<FindTicketForm />} />;

  // The form waits for the answer, so nobody fills it in for a closed shop and then loses it.
  return (
    <div className="flex min-h-dvh flex-col text-foreground">
      <Navbar currentPath="/upload" />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-8 pb-12 sm:px-6 sm:pt-12">
        {online === null ? <UploadSkeleton /> : <ShopOffline />}
      </main>
    </div>
  );
}

export function UploadView() {
  // Keyed by shop, so one shop's files are never offered to another.
  return <ForShop>{(shop) => <Upload key={shop.id} shop={shop} />}</ForShop>;
}
