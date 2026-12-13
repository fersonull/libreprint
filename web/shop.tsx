"use client";

import { Suspense, useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { UploadSkeleton } from "@/shared/components/skeletons";
import { OWN_SHOP, ShopProvider, shopFetch, type Shop } from "@/shared/lib/shop";
import { SHOPS } from "./shops";

const toShop = ({ id, url }: (typeof SHOPS)[number]): Shop => ({
  id,
  base: url.replace(/\/+$/, ""),
  ticketHref: (codeOrId) => `/ticket?${new URLSearchParams({ shop: id, code: codeOrId })}`,
  uploadHref: `/upload?shop=${id}`,
  queueHref: `/queue?shop=${id}`,
  howToHref: `/how-to?shop=${id}`,
  settingsHref: `/settings?shop=${id}`,
  worker: { url: `/sw.js?shop=${id}`, scope: `/n/${id}/` },
});

// Built once, so a shop keeps the same identity between renders.
export const ALL_SHOPS = SHOPS.map((entry) => ({ ...entry, shop: toShop(entry) }));

const LAST_SHOP = "libreprint:last-shop";

/** The shop this device last reached, so the list can put it first. Storage can be blocked; then none is. */
export function useLastShop() {
  return useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return localStorage.getItem(LAST_SHOP);
      } catch {
        return null;
      }
    },
    () => null
  );
}

export function rememberShop(id: string) {
  try {
    localStorage.setItem(LAST_SHOP, id);
  } catch {}
}

function Gate({ children }: { children: (shop: Shop) => ReactNode }) {
  const router = useRouter();
  const id = useSearchParams().get("shop");
  const found = ALL_SHOPS.find((s) => s.id === id) ?? (!id && ALL_SHOPS.length === 1 ? ALL_SHOPS[0] : undefined);

  useEffect(() => {
    if (!found) router.replace("/");
  }, [found, router]);

  return found ? <ShopProvider value={found.shop}>{children(found.shop)}</ShopProvider> : null;
}

/** Renders a customer page for the shop named in ?shop=. */
export function ForShop({ children }: { children: (shop: Shop) => ReactNode }) {
  return (
    // What the exported HTML shows until the script has read ?shop=.
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-2xl px-4 pt-24 sm:px-6">
          <UploadSkeleton />
        </main>
      }
    >
      <Gate>{children}</Gate>
    </Suspense>
  );
}

const NO_SHOP: Shop = { ...OWN_SHOP, uploadHref: "/", noShop: true };

function KeepShop({ children }: { children: ReactNode }) {
  const id = useSearchParams().get("shop");
  const found = ALL_SHOPS.find((s) => s.id === id);
  return <ShopProvider value={found?.shop ?? NO_SHOP}>{children}</ShopProvider>;
}

/** For pages that need no shop: links stay on the shop named in ?shop=, and nobody is sent away without one. Without one there are no page links. */
export function ForAnyShop({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <KeepShop>{children}</KeepShop>
    </Suspense>
  );
}

/** Whether the shop's app answers right now; null while checking. `recheck` asks again. */
export function useOnline(shop: Shop) {
  const [online, setOnline] = useState<boolean | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let alive = true;
    shopFetch(shop, "/api/queue", { signal: AbortSignal.timeout(6000) })
      // An error or warning page is not the app.
      .then((res) => res.ok && (res.headers.get("content-type") ?? "").includes("json"))
      .catch(() => false)
      .then((up) => alive && setOnline(up));
    return () => {
      alive = false;
    };
  }, [shop, round]);

  const recheck = useCallback(() => {
    setOnline(null);
    setRound((n) => n + 1);
  }, []);
  return { online, recheck };
}
