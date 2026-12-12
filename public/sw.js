// Service worker: shows "printing" / "ready" notifications for tickets this browser subscribed to,
// and an offline screen when a page cannot load. Nothing else is cached, so updates are never stale.
// On the customer site the worker is registered as sw.js?shop=<id>, and tickets live at /ticket?shop=<id>&code=<ticket>.
function onThisSite(url) {
  const shop = new URLSearchParams(self.location.search).get("shop");
  if (!shop || !url.startsWith("/ticket/")) return url;
  return "/ticket?" + new URLSearchParams({ shop, code: url.slice("/ticket/".length) });
}

const OFFLINE = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="light dark">
<title>libreprint: offline</title>
<style>body{margin:0;box-sizing:border-box;min-height:100vh;display:grid;place-content:center;gap:12px;padding:24px;text-align:center;font:16px system-ui,sans-serif}
h1{margin:0;font-size:20px}p{margin:0;opacity:.7}button{justify-self:center;min-height:44px;padding:0 24px;border:0;border-radius:999px;font:inherit;background:CanvasText;color:Canvas}</style>
<h1>No internet connection</h1><p>Check your Wi-Fi or mobile data, then try again.</p>
<button onclick="location.reload()">Reload</button></html>`;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(() => new Response(OFFLINE, { headers: { "content-type": "text/html; charset=utf-8" } }))
  );
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "libreprint", body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "libreprint", {
      body: data.body || "",
      icon: "/apple-icon.png",
      // Android draws the badge from transparency alone, so an opaque icon shows as a white square.
      badge: "/badge.png",
      tag: data.tag,
      renotify: true,
      data: { url: onThisSite(data.url || "/") },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => w.url === url);
      return open ? open.focus() : self.clients.openWindow(url);
    })
  );
});
