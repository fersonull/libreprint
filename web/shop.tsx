"use client";

import { Suspense, createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { UploadSkeleton } from "@/shared/components/skeletons";
import { OWN_SHOP, ShopProvider, shopFetch, type Shop } from "@/shared/lib/shop";
import { isShopList, type ShopEntry } from "./shop-list";
import { SHOPS } from "./shops";

const toShop = ({ id, url }: ShopEntry): Shop => ({
  id,
  base: url.replace(/\/+$/, ""),
  ticketHref: (codeOrId) => `/ticket?${new URLSearchParams({ shop: id, code: codeOrId })}`,
  uploadHref: `/upload?shop=${id}`,
  queueHref: `/queue?shop=${id}`,
  howToHref: `/how-to?shop=${id}`,
  settingsHref: `/settings?shop=${id}`,
  worker: { url: `/sw.js?shop=${id}`, scope: `/n/${id}/` },
});

// Made once per address, so a shop keeps the same identity between renders and list updates.
const made = new Map<string, Shop>();
export function shopFor(entry: ShopEntry) {
  const key = `${entry.id} ${entry.url}`;
  let shop = made.get(key);
  if (!shop) made.set(key, (shop = toShop(entry)));
  return shop;
}

/** `all` includes hidden shops, which old tickets still need; `asked` once the server has answered or failed. */
type ShopList = { all: (ShopEntry & { shop: Shop })[]; asked: boolean };
const toList = (entries: ShopEntry[], asked: boolean): ShopList => ({ all: entries.map((e) => ({ ...e, shop: shopFor(e) })), asked });

const SAVED_LIST = "libreprint:shops";
const BUILT_IN = toList(SHOPS, false);
let current: ShopList | null = null;
let entries = SHOPS;
const listeners = new Set<() => void>();

// The last list this device fetched, so it works while the server can't be reached.
function read(): ShopList {
  if (current) return current;
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED_LIST) ?? "null");
    if (isShopList(saved)) entries = saved;
  } catch {}
  return (current = toList(entries, false));
}

let asking = false;
export function refreshShops() {
  if (asking) return;
  asking = true;
  read();
  // Never the browser's copy, which could show a shop that was just hidden.
  fetch("/api/shops", { cache: "no-store", signal: AbortSignal.timeout(6000) })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (!isShopList(data?.shops) || JSON.stringify(data.shops) === JSON.stringify(entries)) return false;
      entries = data.shops;
      try {
        localStorage.setItem(SAVED_LIST, JSON.stringify(entries));
      } catch {}
      return true;
    })
    .catch(() => false)
    .then((changed) => {
      asking = false;
      if (!changed && current?.asked) return;
      current = toList(entries, true);
      listeners.forEach((l) => l());
    });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  refreshShops();
  return () => {
    listeners.delete(listener);
  };
}

/** The shop list, fetched from the server and kept up to date by whoever polls it. */
export function useShopList() {
  const { all, asked } = useSyncExternalStore(subscribe, read, () => BUILT_IN);
  return { all, visible: all.filter((s) => !s.hidden), asked };
}

const LAST_SHOP = "libreprint:last-shop";

/**
 * The shop this device last reached, so the list can put it first: undefined until the page is
 * running, null if there is none or storage is blocked.
 */
export function useLastShop() {
  return useSyncExternalStore<string | null | undefined>(
    () => () => {},
    () => {
      try {
        return localStorage.getItem(LAST_SHOP);
      } catch {
        return null;
      }
    },
    () => undefined
  );
}

export function rememberShop(id: string) {
  try {
    localStorage.setItem(LAST_SHOP, id);
  } catch {}
}

/**
 * The shop the customer is using. The shell sets it, and keeps it while they look at the shop list,
 * so a page they come back to is still theirs. "" is none chosen.
 */
const ShopId = createContext("");
export const ShopIdProvider = ShopId.Provider;

function useChosenShop() {
  const id = useContext(ShopId);
  const { all, visible, asked } = useShopList();
  const found = all.find((s) => s.id === id) ?? (!id && visible.length === 1 ? visible[0] : undefined);
  return { found, asked };
}

function Gate({ children }: { children: (shop: Shop) => ReactNode }) {
  const router = useRouter();
  const { found, asked } = useChosenShop();

  // Not before the server has answered: the link may name a shop added since this device last looked.
  useEffect(() => {
    if (!found && asked) router.replace("/");
  }, [found, asked, router]);

  return found ? <ShopProvider value={found.shop}>{children(found.shop)}</ShopProvider> : <Waiting />;
}

export function Waiting() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 pt-24 sm:px-6">
      <UploadSkeleton />
    </main>
  );
}

/** Renders a customer page for the shop named in ?shop=. */
export function ForShop({ children }: { children: (shop: Shop) => ReactNode }) {
  return (
    // For what the page reads from its address (the queue's page, the ticket's code).
    <Suspense fallback={<Waiting />}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}

const NO_SHOP: Shop = { ...OWN_SHOP, uploadHref: "/", noShop: true };

function KeepShop({ children }: { children: ReactNode }) {
  const { found } = useChosenShop();
  return <ShopProvider value={found?.shop ?? NO_SHOP}>{children}</ShopProvider>;
}

/** For pages that need no shop: links stay on the chosen shop, and nobody is sent away without one. Without one there are no page links. */
export function ForAnyShop({ children }: { children: ReactNode }) {
  return <KeepShop>{children}</KeepShop>;
}

// Not a WebSocket: the list comes from a serverless function, and zrok's warning page answers any browser WebSocket to
// a shop, because the handshake cannot carry the header that skips it. So the page asks again.
export function useWhileVisible(tick: () => void, ms: number) {
  useEffect(() => {
    const run = () => {
      if (document.visibilityState === "visible") tick();
    };
    const id = setInterval(run, ms);
    document.addEventListener("visibilitychange", run);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", run);
    };
  }, [tick, ms]);
}

/** Keeps the shop list current while a page showing it is open. */
export function useNewShops() {
  useWhileVisible(refreshShops, 30_000);
}

/**
 * Whether the shop's app answers right now; null while checking. `recheck` asks again. `live` keeps
 * asking; leave it off where the answer would swap out a form being filled in.
 */
export function useOnline(shop: Shop, live = false) {
  const [online, setOnline] = useState<boolean | null>(null);
  const [inLine, setInLine] = useState<number | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let alive = true;
    shopFetch(shop, "/api/queue", { signal: AbortSignal.timeout(6000) })
      // An error or warning page is not the app.
      .then(async (res) => {
        if (!res.ok || !(res.headers.get("content-type") ?? "").includes("json")) {
          return { up: false, total: null as number | null };
        }
        const data = (await res.json().catch(() => null)) as { total?: unknown } | null;
        return { up: true, total: typeof data?.total === "number" ? data.total : null };
      })
      .catch(() => ({ up: false, total: null as number | null }))
      .then(({ up, total }) => {
        if (!alive) return;
        setOnline(up);
        setInLine(total);
      });
    return () => {
      alive = false;
    };
  }, [shop, round]);

  // The last answer stays on screen while the next one is on its way.
  const poll = useCallback(() => {
    if (live) setRound((n) => n + 1);
  }, [live]);
  useWhileVisible(poll, 10_000);

  const recheck = useCallback(() => {
    setOnline(null);
    setInLine(null);
    setRound((n) => n + 1);
  }, []);
  return { online, inLine, recheck };
}
