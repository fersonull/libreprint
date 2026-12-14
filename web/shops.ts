import type { ShopEntry } from "./shop-list";

/**
 * The shops the list starts with. Once saved from /admin, the stored list replaces it, and this one
 * is only used by a device that has never been able to fetch that. Only listed addresses are ever
 * used, so a crafted link cannot send a customer's documents anywhere else.
 */
export const SHOPS: ShopEntry[] = [
  // `id` appears in links and saved tickets: letters, digits and dashes, and don't change it later.
  {
    id: "dev",
    name: "libreprint",
    area: "Pinamalayan",
    url: "https://libreprintv2.shares.zrok.io",
  },
  {
    id: "libreprintdev-calapan",
    name: "libreprintdev",
    area: "Calapan",
    url: "https://lpdevtest.shares.zrok.io",
  },
];
