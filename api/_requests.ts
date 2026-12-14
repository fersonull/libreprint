// What /api/requests does. Anyone may ask to be listed; only the admin sees or dismisses requests,
// and listing one goes through /api/shops like any other change.
import { readShopList, type ShopRequest } from "../web/shop-list.js";
import { readPublished, refuse, reply, type Store } from "./_shops.js";

/** Anyone can send a request, so only this many are held at once. */
export const MAX_REQUESTS = 20;

export async function handleRequests(request: Request, shops: Store, requests: Store, password: string | undefined, failureDelay = 1000) {
  const { method } = request;
  if (method !== "GET" && method !== "POST" && method !== "DELETE") return reply(405, { error: "Method not allowed." });
  if (method !== "POST") {
    const refusal = await refuse(request, password, failureDelay);
    if (refusal) return refusal;
  }

  let entry: ShopRequest | null = null;
  if (method === "POST") {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const checked = readShopList([{ id: "new", name: body?.name, area: body?.area, url: body?.url }]);
    if (typeof checked === "string") return reply(400, { error: checked });
    const [{ name, area, url }] = checked;
    entry = { name, area, url };
  }

  try {
    const listed = new Set((await readPublished(shops)).shops.map((s) => s.url.toLowerCase()));
    if (entry && listed.has(entry.url)) return reply(200, { status: "listed" });
    const drop = entry?.url ?? new URL(request.url).searchParams.get("url");

    // Again if another request was saved in between.
    for (let attempt = 0; attempt < 3; attempt++) {
      const stored = await requests.read();
      // Listed ones are answered, so they fall away without anyone clearing them.
      const pending = (stored ? (JSON.parse(stored.text) as ShopRequest[]) : []).filter((r) => !listed.has(r.url));
      if (method === "GET") return reply(200, { requests: pending });
      const next = pending.filter((r) => r.url !== drop);
      if (entry) {
        if (next.length >= MAX_REQUESTS) return reply(429, { error: "Too many shops are waiting. Ask the site manager directly." });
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
