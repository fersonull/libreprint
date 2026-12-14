// Self-check for the shop list rules and /api/shops. Run: bun run web/shop-list.check.ts
import { handleShops, type Store } from "../api/_shops";
import { newShopId, readShopList } from "./shop-list";
import { SHOPS } from "./shops";

const good = { id: "a", name: " Shop A ", area: "", url: "HTTPS://a.shares.zrok.io/" };
const list = readShopList([good]);
console.assert(Array.isArray(list) && list[0].name === "Shop A" && list[0].url === "https://a.shares.zrok.io", "tidies a good entry");
for (const url of ["http://a.shares.zrok.io", "https://evil.example", "https://a.shares.zrok.io.evil.example", "https://a.shares.zrok.io@evil.example", "javascript:alert(1)"]) {
  console.assert(typeof readShopList([{ ...good, url }]) === "string", `refuses ${url}`);
}
console.assert(typeof readShopList([good, good]) === "string", "refuses a repeated ID");
console.assert(typeof readShopList([good], ["a", "b"]) === "string", "refuses dropping a published shop");
console.assert(newShopId("Shop A", "Town", ["shop-a-town"]) === "shop-a-town-2", "makes a free ID");

let saved: { text: string; version: string } | null = null;
const store: Store = {
  read: async () => saved,
  write: async (text, version) => (version === (saved?.version ?? null) ? (saved = { text, version: `v${text.length}` }).version : false),
};
const password = "a long test password ñ";
const call = async (method: string, sent?: string, body?: object) => {
  const res = await handleShops(
    new Request("http://site/api/shops", { method, headers: sent === undefined ? {} : { authorization: `Bearer ${encodeURIComponent(sent)}` }, body: body && JSON.stringify(body) }),
    store,
    password,
    0
  );
  return { status: res.status, ...(await res.json()) };
};

console.assert((await call("GET")).shops.length === SHOPS.length, "starts with the built-in shops");
console.assert((await call("GET", "wrong")).status === 401, "wrong password");
console.assert((await call("PUT", undefined, { shops: SHOPS, version: null })).status === 401, "no password, no saving");
console.assert((await call("DELETE", password)).status === 405, "no other methods");
console.assert((await handleShops(new Request("http://site/api/shops", { method: "PUT" }), store, "short")).status === 503, "a short password is refused");
console.assert((await call("PUT", password, { shops: [], version: null })).status === 400, "cannot drop shops");
const first = await call("PUT", password, { shops: [...SHOPS, good], version: null });
console.assert(first.status === 200 && (await call("GET")).shops.length === SHOPS.length + 1, "saves");
console.assert((await call("PUT", password, { shops: first.shops, version: null })).status === 409, "a stale version is refused");
console.log("shop-list ok");
