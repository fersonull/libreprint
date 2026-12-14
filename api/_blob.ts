// One JSON file in the private Vercel Blob store.
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import type { Store } from "./_shops.js";

export function blobStore(path: string): Store {
  return {
    async read() {
      // Past the cache, so a save is seen at once.
      const found = await get(path, { access: "private", useCache: false });
      if (found?.statusCode !== 200) return null;
      return { text: await new Response(found.stream).text(), version: found.blob.etag };
    },
    async write(text, version) {
      try {
        const saved = await put(path, text, {
          access: "private",
          contentType: "application/json",
          ...(version !== null && { allowOverwrite: true, ifMatch: version }),
        });
        return saved.etag;
      } catch (error) {
        if (error instanceof BlobPreconditionFailedError) return false;
        throw error;
      }
    },
  };
}
