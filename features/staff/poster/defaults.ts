import "server-only";
import { networkInterfaces } from "node:os";
import { lanAddress, type PosterInfo } from "./info";

/** The customer site's entry for this shop's link, or undefined if it isn't listed or the site can't be asked. */
async function listed(site: string, shopUrl: string) {
  try {
    const res = await fetch(`${site}/api/shops`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
    const { shops } = (await res.json()) as { shops: { id: string; name: string; url: string }[] };
    return shops.find((s) => s.url === shopUrl);
  } catch {
    return undefined;
  }
}

/** What the poster starts with, from how this shop is running. `host` is the address the page was opened at. */
export async function posterDefaults(host: string): Promise<PosterInfo> {
  const zrok = process.env.LIBREPRINT_ZROK_NAME;
  const zrokUrl = zrok ? `https://${zrok}.shares.zrok.io` : "";
  const site = process.env.SITE_ORIGIN?.replace(/\/+$/, "");
  const entry = site && zrokUrl ? await listed(site, zrokUrl) : undefined;
  const ip = lanAddress(networkInterfaces(), host);

  return {
    shopName: process.env.LIBREPRINT_SHOP_NAME || entry?.name || "libreprint",
    wifiName: "",
    wifiPassword: "",
    lanUrl: ip ? `http://${ip}:${process.env.PORT || 3000}/upload` : "",
    // A listed shop gets the customer site's link; otherwise its own public one.
    onlineUrl: entry ? `${site}/upload?shop=${encodeURIComponent(entry.id)}` : zrokUrl && `${zrokUrl}/upload`,
  };
}
