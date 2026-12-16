import type { UploadFileItem } from "./upload-form";

/**
 * The form as the customer left it, kept in this browser so a refresh does not lose their documents.
 * It never leaves the device, goes after a day, and is cleared when the ticket is sent.
 */
export type Draft = { clientName: string; contact: string; files: UploadFileItem[]; selectedId: string | null };

const DAY = 24 * 60 * 60 * 1000;
const STORE = "drafts";

function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("libreprint", 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// Storage can be missing or refuse (private tabs, full disk): the form then simply is not remembered.
async function run<T>(mode: IDBTransactionMode, request: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = request(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

/** One draft per shop: "" is the shop's own app. */
const keyOf = (shopId: string) => shopId || "own";

export async function loadDraft(shopId: string): Promise<Draft | null> {
  try {
    const saved = await run<{ at: number; draft: Draft } | undefined>("readonly", (s) => s.get(keyOf(shopId)));
    if (!saved || Date.now() - saved.at > DAY) return null;
    // Drafts saved before the contact field existed.
    return { ...saved.draft, contact: saved.draft.contact ?? "" };
  } catch {
    return null;
  }
}

export async function saveDraft(shopId: string, draft: Draft) {
  try {
    await run("readwrite", (s) => s.put({ at: Date.now(), draft }, keyOf(shopId)));
  } catch {}
}

export async function clearDraft(shopId: string) {
  try {
    await run("readwrite", (s) => s.delete(keyOf(shopId)));
  } catch {}
}
