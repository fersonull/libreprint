// What /api/shops does, apart from where the list is stored. Files starting with "_" are not routes.
// Vercel runs these as plain ES modules: relative imports need their ".js".
import { createHash, timingSafeEqual } from "node:crypto";
import { readShopList, type ShopEntry } from "../web/shop-list.js";
import { SHOPS } from "../web/shops.js";

export type Store = {
  read(): Promise<{ text: string; version: string } | null>;
  /** Saves over `version` (null: there is no list yet). False if someone else saved first. */
  write(text: string, version: string | null): Promise<string | false>;
};

export const MIN_PASSWORD = 16;

const digest = (value: string) => createHash("sha256").update(value).digest();

export function reply(status: number, body: object, cache = "no-store") {
  return Response.json(body, { status, headers: { "Cache-Control": cache, Vary: "Authorization" } });
}

/** An error reply, or null if the request carries the admin password. */
export async function refuse(request: Request, password: string | undefined, failureDelay: number) {
  if (!password || password.length < MIN_PASSWORD) {
    return reply(503, { error: `Set ADMIN_PASSWORD (at least ${MIN_PASSWORD} characters) in the site's settings, then redeploy.` });
  }
  const sent = request.headers.get("authorization")?.match(/^Bearer (.*)$/)?.[1] ?? "";
  // Compared URL-encoded, which is how it is sent: headers cannot hold every character.
  if (timingSafeEqual(digest(sent), digest(encodeURIComponent(password)))) return null;
  await new Promise((done) => setTimeout(done, failureDelay));
  return reply(401, { error: "Wrong password." });
}

/** The published list: until the first save, the one built into the site. */
export async function readPublished(store: Store) {
  const stored = await store.read();
  return { shops: stored ? (JSON.parse(stored.text) as ShopEntry[]) : SHOPS, version: stored?.version ?? null };
}

export async function handleShops(request: Request, store: Store, password: string | undefined, failureDelay = 1000) {
  if (request.method !== "GET" && request.method !== "PUT") return reply(405, { error: "Method not allowed." });
  const signedIn = request.method === "PUT" || request.headers.has("authorization");
  if (signedIn) {
    const refusal = await refuse(request, password, failureDelay);
    if (refusal) return refusal;
  }
  try {
    const { shops, version } = await readPublished(store);

    if (request.method === "GET") {
      return reply(200, { shops, version }, signedIn ? "no-store" : "public, max-age=0, s-maxage=30, stale-while-revalidate=30");
    }

    const body = (await request.json().catch(() => null)) as { shops?: unknown; version?: unknown; deleted?: unknown } | null;
    const changedElsewhere = () => reply(409, { error: "The list was changed somewhere else. Reload the page and try again." });
    if (body?.version !== version) return changedElsewhere();
    const deleted: unknown[] = Array.isArray(body.deleted) ? body.deleted : [];
    const next = readShopList(body.shops, shops.map((s) => s.id).filter((id) => !deleted.includes(id)));
    if (typeof next === "string") return reply(400, { error: next });
    const saved = await store.write(JSON.stringify(next), version);
    return saved === false ? changedElsewhere() : reply(200, { shops: next, version: saved });
  } catch (error) {
    console.error("Shop list:", error);
    return reply(503, { error: "The shop list store can't be reached. Check that the Blob store is connected." });
  }
}
