"use client";

// Talking to the site's API, and asking each shop how it is doing right now.
import { useCallback, useEffect, useRef, useState } from "react";
import { shopFetch } from "@/shared/lib/shop";
import type { ShopEntry } from "../shop-list";
import { shopFor, useWhileVisible } from "../shop";

export const UNREACHABLE = "Couldn't reach the server. Try again.";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** Signed in by cookie, which the browser sends itself; the password is only used to get one. */
export async function api(path: string, { method = "GET", body, password }: { method?: string; body?: object; password?: string } = {}) {
  const res = await fetch(path, {
    method,
    headers: {
      ...(password !== undefined && { authorization: `Bearer ${encodeURIComponent(password)}` }),
      ...(body && { "content-type": "application/json" }),
    },
    body: body && JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok || !data) throw new ApiError(data?.error ?? UNREACHABLE, res?.status ?? 0);
  return data;
}

/** A shop's public queue right now. `ready` is today's finished orders, which the shop caps at 30. */
export type Live = { online: boolean; ms: number; waiting: number; printing: number; ready: number; queue: Order[]; done: Order[] };
/** As the public board shows it: a partly hidden ticket code and where it is. */
export type Order = { code: string; status: "queued" | "printing" | "done" };
export const READY_CAP = 30;

async function look(shop: ShopEntry): Promise<Live> {
  const started = performance.now();
  try {
    const res = await shopFetch(shopFor(shop), "/api/queue", { signal: AbortSignal.timeout(6000) });
    // An error or warning page is not the app.
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    const printing = data.waiting.filter((t: { status: string }) => t.status === "printing").length;
    return { online: true, ms: Math.round(performance.now() - started), waiting: data.total - printing, printing, ready: data.ready.length, queue: data.waiting, done: data.ready };
  } catch {
    return { online: false, ms: 0, waiting: 0, printing: 0, ready: 0, queue: [], done: [] };
  }
}

/** Live figures for every shop, by address. `onChange` hears when one goes offline or comes back. */
export function useLive(shops: ShopEntry[], onChange: (shop: ShopEntry, online: boolean) => void) {
  const [live, setLive] = useState<Record<string, Live>>({});
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const seen = useRef(new Map<string, { online: boolean; misses: number }>());
  const latest = useRef({ shops, onChange });
  useEffect(() => {
    latest.current = { shops, onChange };
  });

  const refresh = useCallback(async () => {
    if (!latest.current.shops.length) return;
    await Promise.all(
      latest.current.shops.map(async (shop) => {
        const now = await look(shop);
        const was = seen.current.get(shop.url);
        const misses = now.online ? 0 : (was?.misses ?? 0) + 1;
        // One missed answer is often just the link, so a shop that was up stays up until the second.
        if (was?.online && !now.online && misses < 2) return void seen.current.set(shop.url, { online: true, misses });
        seen.current.set(shop.url, { online: now.online, misses });
        setLive((all) => ({ ...all, [shop.url]: now }));
        if (was && was.online !== now.online) latest.current.onChange(shop, now.online);
      })
    );
    setUpdatedAt(Date.now());
  }, []);

  const addresses = shops.map((s) => s.url).join(" ");
  useEffect(() => {
    void refresh();
  }, [addresses, refresh]);
  useWhileVisible(refresh, 15_000);

  return { live, updatedAt, refresh };
}
