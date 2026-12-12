"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SubmitAnotherLink, TicketNotFound, TicketTracker } from "@/features/ticket";
import { Navbar } from "@/shared/components/navbar";
import { Button } from "@/shared/components/ui/button";
import { Spinner } from "@/shared/components/ui/spinner";
import { useI18n } from "@/shared/lib/i18n";
import { shopFetch, type Shop } from "@/shared/lib/shop";
import type { PrintFile, Ticket } from "@/shared/server/db";
import { ForShop } from "../../shop";

type Found = { ticket: Ticket; files: PrintFile[]; vapidPublicKey: string };
type State = Found | "loading" | "missing" | "limited" | "unreachable";

function Lookup({ shop, code }: { shop: Shop; code: string }) {
  const { t } = useI18n();
  const [state, setState] = useState<State>("loading");

  const load = useCallback(async () => {
    try {
      const res = await shopFetch(shop, `/api/tickets/${encodeURIComponent(code)}`);
      setState(res.ok ? await res.json() : res.status === 404 ? "missing" : res.status === 429 ? "limited" : "unreachable");
    } catch {
      setState("unreachable");
    }
  }, [shop, code]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set only after the request answers
    void load();
  }, [load]);

  if (state === "loading") return <Spinner className="mx-auto mt-16 size-6" />;
  if (state === "missing" || state === "limited") return <TicketNotFound code={code} limited={state === "limited"} />;
  if (state === "unreachable") {
    return (
      <div className="mx-auto max-w-md py-16 text-center" role="alert">
        <p className="text-[15px] text-muted-foreground">{t("shop_unreachable")}</p>
        <Button
          variant="outline"
          className="mt-4 h-11"
          onClick={() => {
            setState("loading");
            void load();
          }}
        >
          {t("shop_retry")}
        </Button>
      </div>
    );
  }
  return (
    <>
      <div className="mb-4">
        <SubmitAnotherLink />
      </div>
      <TicketTracker initialTicket={state.ticket} initialFiles={state.files} vapidPublicKey={state.vapidPublicKey} />
    </>
  );
}

function TicketView({ shop }: { shop: Shop }) {
  const code = useSearchParams().get("code") ?? "";

  return (
    <div className="flex min-h-screen flex-col text-foreground">
      <Navbar currentPath="/ticket" />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-5 pb-12 sm:pt-8">
        {code ? <Lookup key={`${shop.id}:${code}`} shop={shop} code={code} /> : <TicketNotFound code="" />}
      </main>
    </div>
  );
}

export default function Page() {
  return <ForShop>{(shop) => <TicketView shop={shop} />}</ForShop>;
}
