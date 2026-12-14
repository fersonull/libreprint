// What /api/requests does. Anyone may ask for a shop to be listed or removed; only the admin sees or
// dismisses requests, and acting on one goes through /api/shops like any other change.
import { readShopList, type ShopRequest } from "../web/shop-list.js";
import { readPublished, refuse, reply, type Store } from "./_shops.js";

/** Anyone can send a request, so only this many of each kind are held at once. */
export const MAX_REQUESTS = 20;

export async function handleRequests(request: Request, shops: Store, requests: Store, password: string | undefined, failureDelay = 1000) {
  const { method } = request;
  if (method !== "GET" && method !== "POST" && method !== "DELETE") return reply(405, { error: "Method not allowed." });
  if (method !== "POST") {
    const refusal = await refuse(request, password, failureDelay);
    if (refusal) return refusal;
  }

  let entry: ShopRequest | null = null;
  let removal: string | null = null;
  if (method === "POST") {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (body?.remove === true) {
      removal = typeof body.url === "string" ? body.url.trim().toLowerCase().replace(/\/+$/, "") : "";
    } else {
      const checked = readShopList([{ id: "new", name: body?.name, area: body?.area, url: body?.url }]);
      if (typeof checked === "string") return reply(400, { error: checked });
      const [{ name, area, url }] = checked;
      entry = { name, area, url };
    }
  }

  try {
    const published = (await readPublished(shops)).shops;
    const listed = new Set(published.map((s) => s.url.toLowerCase()));
    if (entry && listed.has(entry.url)) return reply(200, { status: "listed" });
    if (removal !== null) {
      const shop = published.find((s) => s.url.toLowerCase() === removal);
      if (!shop) return reply(200, { status: "not-listed" });
      // The name and area as published, so a request cannot pose as another shop.
      entry = { name: shop.name, area: shop.area, url: removal, remove: true };
    }
    const drop = entry?.url ?? new URL(request.url).searchParams.get("url");

    // Again if another request was saved in between.
    for (let attempt = 0; attempt < 3; attempt++) {
      const stored = await requests.read();
      // Answered ones fall away by themselves: a shop now listed, or one asking to go that is gone.
      const pending = (stored ? (JSON.parse(stored.text) as ShopRequest[]) : []).filter((r) => listed.has(r.url) === !!r.remove);
      if (method === "GET") return reply(200, { requests: pending });
      const next = pending.filter((r) => r.url !== drop);
      if (entry) {
        const removing = !!entry.remove;
        if (next.filter((r) => !!r.remove === removing).length >= MAX_REQUESTS) return reply(429, { error: "Too many shops are waiting. Ask the site manager directly." });
        next.push(entry);
      }
      if ((await requests.write(JSON.stringify(next), stored?.version ?? null)) !== false) {
        return reply(200, entry ? { status: "pending" } : { requests: next });
      }
    }
    return reply(503, { error: "The site is busy. Try again." });
  } catch (error) {
    console.error("Shop requests:", error);
    return reply(503, { error: "The shop list store can't be reached. Try again later." });
  }
}
