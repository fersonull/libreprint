"use client";

import { toast } from "@/shared/components/toast";
import type { Live } from "./data";

export function Status({ live }: { live: Live | undefined }) {
  return (
    <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
      <span className={`size-2.5 shrink-0 rounded-full ${live?.online ? "bg-paint" : "border-2 border-muted-foreground"}`} aria-hidden="true" />
      {!live ? "Checking…" : live.online ? `Online · ${live.ms} ms` : "Offline"}
    </span>
  );
}

export function PageTitle({ title, hint, children }: { title: string; hint: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-[22px] font-[650] tracking-[-0.02em]">{title}</h1>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
      {children}
    </header>
  );
}

export async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Link copied.", "success");
  } catch {
    toast(`Couldn't copy. The link is ${text}`, "warning");
  }
}

/** One shop's own panel. It is named in ?id=, because a static site can't make a page for each one. */
export const SHOP_PANEL = "/admin/shops/view";
export const adminShopHref = (id: string, page?: "queue" | "settings") => `${SHOP_PANEL}${page ? `/${page}` : ""}?id=${encodeURIComponent(id)}`;

export const shopLink = (id: string) => `${location.origin}/upload?shop=${encodeURIComponent(id)}`;
