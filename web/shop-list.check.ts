// Self-check for the shop list rules and /api/shops. Run: bun run web/shop-list.check.ts
import { handleRequests, MAX_REQUESTS } from "../api/_requests";
import { handleSession, handleShops, type Store } from "../api/_shops";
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
console.assert(newShopId("Peña Café", "", []) === "pena-cafe", "drops accents");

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
// Requests: anyone may ask, only the admin may look or dismiss, and the shop list is never touched.
let asked: { text: string; version: string } | null = null;
let writes = 0;
const requests: Store = {
  read: async () => asked,
  write: async (text, version) => (version === (asked?.version ?? null) ? (asked = { text, version: `r${++writes}` }).version : false),
};
const ask = async (method: string, sent?: string, body?: object, query = "") => {
  const res = await handleRequests(
    new Request(`http://site/api/requests${query}`, { method, headers: sent === undefined ? {} : { authorization: `Bearer ${encodeURIComponent(sent)}` }, body: body && JSON.stringify(body) }),
    store,
    requests,
    password,
    0
  );
  return { status: res.status, body: await res.json() };
};
const listBefore = saved;
const asking = { name: "New", area: "Town", url: "https://new-one.shares.zrok.io" };
console.assert((await ask("POST", undefined, { ...asking, url: "https://evil.example" })).status === 400, "only zrok addresses can ask");
console.assert((await ask("POST", undefined, asking)).body.status === "pending", "takes a request");
console.assert((await ask("POST", undefined, { ...asking, name: "New name" })).body.status === "pending", "asking again replaces it");
console.assert((await ask("GET")).status === 401 && (await ask("DELETE")).status === 401, "requests are private");
const pending = (await ask("GET", password)).body.requests;
console.assert(pending.length === 1 && pending[0].name === "New name", "lists it once");
console.assert((await ask("POST", undefined, { ...asking, url: good.url })).body.status === "listed", "a listed shop is told so");
for (let n = 1; n < MAX_REQUESTS; n++) await ask("POST", undefined, { ...asking, url: `https://n${n}.shares.zrok.io` });
console.assert((await ask("POST", undefined, { ...asking, url: "https://one-more.shares.zrok.io" })).status === 429, "holds only so many");
console.assert((await ask("DELETE", password, undefined, `?url=${encodeURIComponent(asking.url)}`)).body.requests.length === MAX_REQUESTS - 1, "dismisses");
console.assert(saved === listBefore, "the shop list is untouched");

// Removal: a request for a listed shop, then a delete that has to name it.
console.assert((await ask("POST", undefined, { remove: true, url: "https://nobody.shares.zrok.io" })).body.status === "not-listed", "only listed shops can ask to go");
console.assert((await ask("POST", undefined, { remove: true, url: good.url.toUpperCase(), name: "Impostor" })).body.status === "pending", "takes a removal request even when joins are full");
const removal = (await ask("GET", password)).body.requests.find((r: { remove?: boolean }) => r.remove);
console.assert(removal?.name === "Shop A", "uses the published name, not the sender's");
const current = await call("GET", password);
const without = current.shops.filter((s: { id: string }) => s.id !== "a");
console.assert((await call("PUT", password, { shops: without, version: current.version })).status === 400, "a shop cannot go unnamed");
console.assert((await call("PUT", password, { shops: without, version: current.version, deleted: ["a"] })).status === 200, "deletes a named shop");
console.assert((await call("GET")).shops.every((s: { id: string }) => s.id !== "a"), "it is gone");
console.assert((await ask("GET", password)).body.requests.every((r: { remove?: boolean }) => !r.remove), "its request is answered");
// Staying signed in: the cookie stands in for the password, and only for as long and as true as it is.
const session = (method: string, headers: Record<string, string> = {}, secret = password) =>
  handleSession(new Request("http://site/api/session", { method, headers }), secret, 0);
const signedIn = await session("POST", { authorization: `Bearer ${encodeURIComponent(password)}` });
const set = signedIn.headers.get("set-cookie")!;
console.assert(/HttpOnly; Secure; SameSite=Strict/.test(set), "scripts and other sites cannot use the cookie");
console.assert((await session("POST", { authorization: "Bearer wrong" })).status === 401, "a wrong password gets no cookie");
const cookie = set.split(";")[0];
const isIn = async (value: string, secret = password) => (await (await session("GET", { cookie: value }, secret)).json()).signedIn;
console.assert(await isIn(cookie), "the cookie is remembered");
console.assert(!(await isIn(cookie, "another-password-entirely")), "a new password signs out");
console.assert(!(await isIn(cookie.replace(/=\d/, "=9"))), "a stretched expiry is refused");
const byCookie = await handleShops(new Request("http://site/api/shops", { method: "PUT", headers: { cookie }, body: "null" }), store, password, 0);
console.assert(byCookie.status === 409, "the cookie is accepted for saving");
console.assert((await session("DELETE")).headers.get("set-cookie")!.includes("Max-Age=0"), "signs out");
console.log("shop-list ok");
