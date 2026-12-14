// The rules for the published shop list, shared by the server function and the admin page.
// Imported by api/, which has no "@/" paths: keep this file free of imports.

export type ShopEntry = { id: string; name: string; area: string; url: string; hidden?: boolean };

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// Customers' documents go to these addresses, so nothing but a zrok share is accepted.
const ADDRESS = /^https:\/\/[a-z0-9]+(-[a-z0-9]+)*\.shares\.zrok\.io$/;

/** The list as it may be published, or what is wrong with it. `keep` are the ids already published. */
export function readShopList(input: unknown, keep: string[] = []): ShopEntry[] | string {
  if (!Array.isArray(input) || input.length > 100) return "Send a list of up to 100 shops.";
  const shops: ShopEntry[] = [];
  for (const raw of input) {
    const { id, name, area, url, hidden } = (raw ?? {}) as Record<string, unknown>;
    if (typeof name !== "string" || !name.trim() || name.trim().length > 60) return "Every shop needs a name of up to 60 characters.";
    const label = name.trim();
    if (typeof area !== "string" || area.trim().length > 60) return `${label}: the town or area can have up to 60 characters.`;
    if (typeof id !== "string" || !ID.test(id) || id.length > 60) return `${label}: the ID can only have small letters, numbers and dashes.`;
    const address = typeof url === "string" ? url.trim().toLowerCase().replace(/\/+$/, "") : "";
    if (address.length > 100 || !ADDRESS.test(address)) return `${label}: the address must look like https://name.shares.zrok.io`;
    if (shops.some((s) => s.id === id)) return `${label}: another shop has the same ID.`;
    if (shops.some((s) => s.url === address)) return `${label}: another shop has the same address.`;
    shops.push({ id, name: label, area: area.trim(), url: address, ...(hidden === true && { hidden: true }) });
  }
  // Saved tickets and installed apps point at a shop by its ID, so one only goes when it is named as deleted.
  const missing = keep.find((id) => !shops.some((s) => s.id === id));
  return missing ? `The shop "${missing}" is missing. To remove a shop, delete it in the shop manager.` : shops;
}

/** A shop asking to be listed (it gets an ID when the admin adds it), or with `remove`, to be taken off. */
export type ShopRequest = { name: string; area: string; url: string; remove?: boolean };

/** A light look at a list this site received or stored, before building links from it. */
export function isShopList(input: unknown): input is ShopEntry[] {
  return (
    Array.isArray(input) &&
    input.every((s) => typeof s?.id === "string" && typeof s.name === "string" && typeof s.area === "string" && typeof s.url === "string")
  );
}

/** A new shop's ID, from its name and area, that no other shop has. */
export function newShopId(name: string, area: string, taken: string[]) {
  // Accents come off first, so "Peña" gives "pena" and not "pe-a".
  const base = `${name} ${area}`.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50).replace(/-+$/, "") || "shop";
  let id = base;
  for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
  return id;
}
