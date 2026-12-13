/** Browser side of web push, shared by the customer's "Notify me" and the staff alerts. */
import type { Shop } from "@/shared/lib/shop";

export type PushEnv = "server" | "insecure" | "unsupported" | "ios-install" | "denied" | "ready";

/** What this browser can do, worked out once on the client. */
export function detectPushEnv(): PushEnv {
  if (!window.isSecureContext) return "insecure";
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const installed = window.matchMedia("(display-mode: standalone)").matches;
  if (ios && !installed) return "ios-install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  return "ready";
}

function keyBytes(base64url: string) {
  const base64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

/** getRegistration answers with the closest scope, which for a shop not yet set up is another worker. */
export async function currentSubscription({ worker }: Shop) {
  const scope = new URL(worker.scope, location.origin).href;
  const reg = (await navigator.serviceWorker.getRegistrations()).find((r) => r.scope === scope);
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/** Waits for this registration's worker; `serviceWorker.ready` never settles for a scope the page is outside of. */
function activated(reg: ServiceWorkerRegistration) {
  const worker = reg.installing ?? reg.waiting;
  if (reg.active || !worker) return Promise.resolve();
  return new Promise<void>((done, fail) => {
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated") done();
      if (worker.state === "redundant") fail(new Error("service worker failed to install"));
    });
  });
}

/** This browser's push subscription for the shop, made if there is none. Ask for permission first. */
export async function subscribePush({ worker }: Shop, vapidPublicKey: string) {
  const reg = await navigator.serviceWorker.register(worker.url, { scope: worker.scope });
  await activated(reg);
  const key = keyBytes(vapidPublicKey);
  const old = await reg.pushManager.getSubscription();
  if (old) {
    const used = new Uint8Array(old.options.applicationServerKey ?? new ArrayBuffer(0));
    if (used.length === key.length && used.every((byte, i) => byte === key[i])) return old;
    // Made with an earlier server key (the shop was reinstalled): pushes to it would be refused.
    await old.unsubscribe();
  }
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
}
