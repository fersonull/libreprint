"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SubmitAnotherLink, TicketNotFound, TicketTracker } from "@/features/ticket";
import { Navbar } from "@/shared/components/navbar";
import { TicketSkeleton } from "@/shared/components/skeletons";
import { shopFetch, type Shop } from "@/shared/lib/shop";
import type { PrintFile, Ticket } from "@/shared/server/db";
import { ShopOffline } from "../offline";
import { ForShop } from "../shop";

type Found = { ticket: Ticket; files: PrintFile[]; vapidPublicKey: string };
type State = Found | "loading" | "missing" | "limited" | "unreachable";

function Lookup({ shop, code }: { shop: Shop; code: string }) {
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

  if (state === "loading") return <TicketSkeleton />;
  if (state === "missing" || state === "limited") return <TicketNotFound code={code} limited={state === "limited"} />;
  if (state === "unreachable") return <ShopOffline />;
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
    <div className="flex min-h-dvh flex-col text-foreground">
      <Navbar currentPath="/ticket" />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-5 pb-12 sm:pt-8">
        {code ? <Lookup key={`${shop.id}:${code}`} shop={shop} code={code} /> : <TicketNotFound code="" />}
      </main>
    </div>
  );
}

export function TicketTab() {
  return <ForShop>{(shop) => <TicketView key={shop.id} shop={shop} />}</ForShop>;
}
