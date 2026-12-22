/**
 * Files shared into libreprint from the OS Share sheet (Web Share Target API).
 * `public/sw.js` stores them in IndexedDB under `"libreprint-share"` before redirecting here;
 * the shop list peeks at them, and the upload form consumes and clears them.
 */

const DB_NAME = "libreprint-share";
const STORE = "pending";
const KEY = "latest";
const TTL_MS = 10 * 60 * 1000;

type StoredShare = { at: number; files: File[] };

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readRecord(clear: boolean): Promise<File[]> {
  if (typeof indexedDB === "undefined") return [];
  try {
    const db = await openDb();
    try {
      const record = await new Promise<StoredShare | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE, clear ? "readwrite" : "readonly");
        const store = tx.objectStore(STORE);
        const req = store.get(KEY);
        req.onsuccess = () => {
          const val = req.result as StoredShare | undefined;
          if (clear && val !== undefined) store.delete(KEY);
          resolve(val);
        };
        req.onerror = () => reject(req.error);
      });
      if (!record || !Array.isArray(record.files)) return [];
      if (Date.now() - record.at > TTL_MS) {
        if (!clear) void clearSharedFiles();
        return [];
      }
      return record.files.filter((entry): entry is File => entry instanceof File);
    } finally {
      db.close();
    }
  } catch {
    return [];
  }
}

/** Non-destructive read so the shop list can show how many shared files are waiting. */
export function peekSharedFiles(): Promise<File[]> {
  return readRecord(false);
}

/** Reads and clears waiting shared files when the upload form takes ownership. */
export function consumeSharedFiles(): Promise<File[]> {
  return readRecord(true);
}

/** Clears waiting shared files without importing them. */
export async function clearSharedFiles(): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const db = await openDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).delete(KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  } catch {}
}

/** Strips `?shared=1` from the current URL without triggering a navigation. */
export function stripSharedQuery(): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (!url.searchParams.has("shared")) return;
  url.searchParams.delete("shared");
  const next = `${url.pathname}${url.search}${url.hash}`;
  window.history.replaceState(window.history.state, "", next);
}
