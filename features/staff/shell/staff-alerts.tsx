"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Spinner } from "@/shared/components/ui/spinner";
import { useI18n } from "@/shared/lib/i18n";
import { currentSubscription, detectPushEnv, subscribePush } from "@/shared/lib/push-client";
import { OWN_SHOP } from "@/shared/lib/shop";

const STORAGE = "libreprint_staff_alerts";

function remembered() {
  try {
    return localStorage.getItem(STORAGE);
  } catch {
    return null;
  }
}

function remember(endpoint: string | null) {
  try {
    if (endpoint) localStorage.setItem(STORAGE, endpoint);
    else localStorage.removeItem(STORAGE);
  } catch {
    // Storage blocked: the button just won't remember it was on.
  }
}

async function send(method: "POST" | "DELETE", body: object) {
  const res = await fetch("/api/staff/push", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`staff alerts: ${res.status}`);
}

/** Stops new-order alerts on this device; also run on sign-out. */
export async function stopStaffAlerts() {
  if (!remembered()) return;
  const sub = await currentSubscription(OWN_SHOP);
  if (sub) await send("DELETE", { endpoint: sub.endpoint });
  // The subscription itself stays: this browser may also be waiting on a ticket of its own.
  remember(null);
}

/** The bell in the staff header: a notification on this device for every new ticket. */
export function StaffAlerts({ vapidPublicKey }: { vapidPublicKey: string }) {
  const { t, lang } = useI18n();
  const env = useSyncExternalStore(() => () => {}, detectPushEnv, () => "server" as const);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (env !== "ready" || Notification.permission !== "granted") return;
    currentSubscription(OWN_SHOP)
      .then(async (sub) => {
        if (!sub || sub.endpoint !== remembered()) return;
        // Sent again in case the shop's records or key were reset, and so the language stays current.
        const fresh = await subscribePush(OWN_SHOP, vapidPublicKey);
        await send("POST", { subscription: fresh.toJSON(), lang });
        remember(fresh.endpoint);
        setOn(true);
      })
      .catch(console.error);
  }, [env, lang, vapidPublicKey]);

  if (env === "server") return null;

  const toggle = async () => {
    if (note) return setNote("");
    if (env !== "ready") {
      return setNote(t(env === "insecure" ? "staff_alerts_https" : env === "ios-install" ? "staff_alerts_ios" : env === "denied" ? "staff_alerts_blocked" : "staff_alerts_unsupported"));
    }
    setBusy(true);
    try {
      if (on) {
        await stopStaffAlerts();
        setOn(false);
        return;
      }
      if ((await Notification.requestPermission()) !== "granted") return setNote(t("staff_alerts_blocked"));
      const sub = await subscribePush(OWN_SHOP, vapidPublicKey);
      await send("POST", { subscription: sub.toJSON(), lang });
      remember(sub.endpoint);
      setOn(true);
      setNote(t("staff_alerts_done"));
    } catch (err) {
      console.error(err);
      // AbortError is the browser failing to reach its push service; Brave has it off by default.
      setNote(t((err as Error).name === "AbortError" ? "push_blocked" : "staff_alerts_failed"));
    } finally {
      setBusy(false);
    }
  };

  const Icon = on ? BellRing : env === "ready" ? Bell : BellOff;

  return (
    // The note hangs from the header, not the button, so it stays on a phone screen.
    <div>
      <Button variant="ghost" size="sm" className="h-10 min-w-10" onClick={toggle} disabled={busy} aria-pressed={on}>
        {busy ? <Spinner data-icon="inline-start" /> : <Icon data-icon="inline-start" className={on ? "text-paint-ink" : ""} aria-hidden="true" />}
        <span className="sr-only sm:not-sr-only">{t(on ? "staff_alerts_on" : "staff_alerts")}</span>
      </Button>
      {/* Always present, so screen readers announce what appears in it. */}
      <div role="status">
        {note && (
          <button type="button" onClick={() => setNote("")} className="absolute top-full right-4 z-10 w-64 sm:right-6 rounded-xl border bg-card p-3 text-left text-[13px] leading-relaxed text-foreground shadow-lg">
            {note}
          </button>
        )}
      </div>
    </div>
  );
}
