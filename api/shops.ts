// The customer site's shop list. The Blob store is found through the project's connection to it.
import { blobStore } from "./_blob.js";
import { handleShops } from "./_shops.js";

const store = blobStore("shops.json");

const route = {
  fetch: (request: Request) => handleShops(request, store, process.env.ADMIN_PASSWORD),
};
export default route;
