// Service worker: shows "printing" / "ready" notifications for tickets this browser subscribed to.
// On the customer site the worker is registered as sw.js?shop=<id>, and tickets live at /ticket?shop=<id>&code=<ticket>.
function onThisSite(url) {
  const shop = new URLSearchParams(self.location.search).get("shop");
  if (!shop || !url.startsWith("/ticket/")) return url;
  return "/ticket?" + new URLSearchParams({ shop, code: url.slice("/ticket/".length) });
}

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
