"use client";

import { useCallback, useEffect, useState, type ComponentProps } from "react";
import { useSearchParams } from "next/navigation";
import { QueueBoard } from "@/features/ticket";
import { Navbar } from "@/shared/components/navbar";
import { Spinner } from "@/shared/components/ui/spinner";
import { useI18n } from "@/shared/lib/i18n";
import { shopFetch, type Shop } from "@/shared/lib/shop";
import { ForShop } from "../../shop";

type Board = Pick<ComponentProps<typeof QueueBoard>, "waiting" | "ready"> & ComponentProps<typeof QueueBoard>["paging"];

function QueueView({ shop }: { shop: Shop }) {
  const { t } = useI18n();
  const page = useSearchParams().get("page") ?? "1";
  const [board, setBoard] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await shopFetch(shop, `/api/queue?page=${encodeURIComponent(page)}`);
      if (!res.ok) throw new Error(String(res.status));
      setBoard(await res.json());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [shop, page]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set only after the request answers
    void load();
  }, [load]);

  return (
    <div className="flex min-h-screen flex-col text-foreground">
      <Navbar currentPath="/queue" />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-8 pb-12 sm:px-6 sm:pt-12">
        {failed && (
          <p className="mb-4 text-sm text-destructive" role="alert">
            {t("shop_unreachable")}
          </p>
        )}
        {board ? <QueueBoard waiting={board.waiting} ready={board.ready} paging={board} onRefresh={load} /> : !failed && <Spinner className="mx-auto size-6" />}
      </main>
    </div>
  );
}

export default function Page() {
  return <ForShop>{(shop) => <QueueView shop={shop} />}</ForShop>;
}
