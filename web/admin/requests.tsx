"use client";

import { EmptyState } from "@/shared/components/empty-state";
import { CounterBell } from "@/shared/components/illustrations";
import { toast } from "@/shared/components/toast";
import { Button } from "@/shared/components/ui/button";
import type { ShopRequest } from "../shop-list";
import { useAdmin } from "./app";
import { PageTitle } from "./shared";

export function RequestCard({ request }: { request: ShopRequest }) {
  const { rows, add, askDelete, dismiss } = useAdmin();

  const accept = () => {
    if (request.remove) {
      const row = rows.find((r) => r.url === request.url);
      if (row) askDelete(row);
      return;
    }
    add({ name: request.name, area: request.area, url: request.url });
    toast(`${request.name} is added. Save to publish it.`, "success");
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl bg-card px-5 py-4">
      <div className="min-w-0 flex-1 basis-48">
        <p className="text-[15px] font-semibold break-words">{request.name}</p>
        {request.area && <p className="text-[13px] break-words text-muted-foreground">{request.area}</p>}
        <a href={request.url} target="_blank" rel="noreferrer" className="text-[13px] break-all text-muted-foreground underline-offset-4 hover:underline">
          {request.url}
        </a>
      </div>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="ghost"
          className="h-11"
          onClick={async () => {
            if (await dismiss(request.url)) toast(request.remove ? `${request.name} stays listed.` : `Dismissed ${request.name}.`, "success");
          }}
        >
          {request.remove ? "Keep it" : "Dismiss"}
        </Button>
        <Button type="button" variant={request.remove ? "destructive" : "default"} className="h-11" onClick={accept}>
          {request.remove ? "Delete" : "Add"}
        </Button>
      </div>
    </div>
  );
}

export function Requests() {
  const { requests, requestError } = useAdmin();
  const groups = [
    { title: "Waiting to be listed", list: requests.filter((r) => !r.remove) },
    { title: "Asking to be removed", list: requests.filter((r) => r.remove) },
  ].filter((group) => group.list.length > 0);

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Requests" hint="Shops asking to be listed or removed. Nothing changes until you save." />
      {requestError && <p role="alert" className="text-sm text-destructive">Couldn&apos;t load requests. {requestError}</p>}
      {groups.length === 0 && !requestError && <EmptyState art={CounterBell} title="No requests" hint="A shop sends one with libreprint shop, or libreprint remove." className="rounded-xl bg-card" />}
      {groups.map(({ title, list }) => (
        <section key={title} aria-label={title} className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold">
            {title} <span className="font-normal text-muted-foreground">· {list.length}</span>
          </h2>
          {list.map((request) => (
            <RequestCard key={request.url} request={request} />
          ))}
        </section>
      ))}
    </div>
  );
}
