// Shops asking to be listed. Kept in their own file, so nothing public can write to the shop list.
import { blobStore } from "./_blob.js";
import { handleRequests } from "./_requests.js";

const shops = blobStore("shops.json");
const requests = blobStore("requests.json");

const route = {
  fetch: (request: Request) => handleRequests(request, shops, requests, process.env.ADMIN_PASSWORD),
};
export default route;
