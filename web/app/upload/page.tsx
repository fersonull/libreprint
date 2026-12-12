"use client";

import { FindTicketForm } from "@/features/ticket";
import { UploadPage } from "@/features/upload";
import { Navbar } from "@/shared/components/navbar";
import { Spinner } from "@/shared/components/ui/spinner";
import type { Shop } from "@/shared/lib/shop";
import { ShopOffline } from "../../offline";
import { ForShop, useOnline } from "../../shop";

function Upload({ shop }: { shop: Shop }) {
  const { online } = useOnline(shop);
  if (online) return <UploadPage after={<FindTicketForm />} />;

  // The form waits for the answer, so nobody fills it in for a closed shop and then loses it.
  return (
    <div className="flex min-h-screen flex-col text-foreground">
      <Navbar currentPath="/upload" />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-8 pb-12 sm:px-6 sm:pt-12">
        {online === null ? <Spinner className="mx-auto size-6" /> : <ShopOffline />}
      </main>
    </div>
  );
}

export default function Page() {
  return <ForShop>{(shop) => <Upload shop={shop} />}</ForShop>;
}
