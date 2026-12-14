// The customer site's shop list, kept in a private Vercel Blob store (BLOB_READ_WRITE_TOKEN).
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { handleShops, type Store } from "./_shops.js";

const PATH = "shops.json";

const blob: Store = {
  async read() {
    // Past the cache, so a save is seen at once.
    const found = await get(PATH, { access: "private", useCache: false });
    if (found?.statusCode !== 200) return null;
    return { text: await new Response(found.stream).text(), version: found.blob.etag };
  },
  async write(text, version) {
    try {
      const saved = await put(PATH, text, {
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

const route = {
  fetch: (request: Request) => handleShops(request, blob, process.env.ADMIN_PASSWORD),
};
export default route;
