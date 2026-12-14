// Signs the shop manager in and out. Needs no store.
import { handleSession } from "./_shops.js";

const route = {
  fetch: (request: Request) => handleSession(request, process.env.ADMIN_PASSWORD),
};
export default route;
