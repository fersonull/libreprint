"use client";

import { createContext, useContext } from "react";

/**
 * Where the customer pages send requests and links. The defaults are the shop's own app, where
 * everything is same-origin; the static customer site (web/) provides one of these per shop.
 */
export type Shop = {
  /** "" on the shop's own app. */
  id: string;
  /** The shop's address, or "" for this origin. */
  base: string;
  ticketHref: (codeOrId: string) => string;
  uploadHref: string;
  queueHref: string;
  howToHref: string;
  aboutHref: string;
  settingsHref: string;
  /** No shop is chosen (the public site's list), so there are no shop pages to link to. */
  noShop?: boolean;
  /** Notification worker: the site needs one registration per shop, each with that shop's push key. */
  worker: { url: string; scope: string };
};

export const OWN_SHOP: Shop = {
  id: "",
  base: "",
  ticketHref: (codeOrId) => `/ticket/${codeOrId}`,
  uploadHref: "/upload",
  queueHref: "/queue",
  howToHref: "/how-to",
  aboutHref: "/about",
  settingsHref: "/settings",
  worker: { url: "/sw.js", scope: "/" },
};

const ShopContext = createContext<Shop>(OWN_SHOP);

export const ShopProvider = ShopContext.Provider;

export function useShop() {
  return useContext(ShopContext);
}

/** fetch against a shop. The header skips zrok's warning page, which would otherwise answer instead of the app. */
export function shopFetch(shop: Pick<Shop, "base">, path: string, init: RequestInit = {}) {
  if (!shop.base) return fetch(path, init);
  return fetch(shop.base + path, { ...init, headers: { ...init.headers, skip_zrok_interstitial: "1" } });
}
