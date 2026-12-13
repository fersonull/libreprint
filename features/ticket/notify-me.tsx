"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Spinner } from "@/shared/components/ui/spinner";
import { useI18n } from "@/shared/lib/i18n";
import { currentSubscription, detectPushEnv, subscribePush } from "@/shared/lib/push-client";
import { shopFetch, useShop } from "@/shared/lib/shop";
import { primeAlertSound } from "./progress-alert";

const noSubscribe = () => () => {};
const storageKey = (ticketId: string) => `libreprint_notify_${ticketId}`;

function remembered(ticketId: string) {
  try {
    return localStorage.getItem(storageKey(ticketId));
  } catch {
    return null;
  }
}

function remember(ticketId: string, endpoint: string | null) {
  try {
    if (endpoint) localStorage.setItem(storageKey(ticketId), endpoint);
    else localStorage.removeItem(storageKey(ticketId));
  } catch {
    // Storage blocked: the button just won't remember it was on.
  }
}

/** "Notify me" for one ticket: push when it starts printing and when it's ready. */
export function NotifyMe({ ticketId, vapidPublicKey }: { ticketId: string; vapidPublicKey: string }) {
  const { t, lang } = useI18n();
  const shop = useShop();
  const env = useSyncExternalStore(noSubscribe, detectPushEnv, () => "server" as const);
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);
  const [failed, setFailed] = useState<"" | "notify_failed" | "push_blocked">("");

  useEffect(() => {
    if (env !== "ready") return;
    let alive = true;
    currentSubscription(shop)
      .then((sub) => alive && setOn(!!sub && sub.endpoint === remembered(ticketId)))
      .catch(() => alive && setOn(false));
    return () => {
      alive = false;
    };
  }, [env, ticketId, shop]);

  const turnOn = async () => {
    primeAlertSound();
    setBusy(true);
    setFailed("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setDenied(permission === "denied");
        return;
      }
      const sub = await subscribePush(shop, vapidPublicKey);
      const res = await shopFetch(shop, `/api/tickets/${ticketId}/push`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON(), lang }),
      });
      if (!res.ok) throw new Error(`subscribe failed: ${res.status}`);
      remember(ticketId, sub.endpoint);
      setOn(true);
    } catch (err) {
      console.error(err);
      // AbortError is the browser failing to reach its push service; Brave has it off by default.
      setFailed((err as Error).name === "AbortError" ? "push_blocked" : "notify_failed");
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    try {
      const sub = await currentSubscription(shop);
      if (sub) {
        await shopFetch(shop, `/api/tickets/${ticketId}/push`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
      }
      remember(ticketId, null);
      setOn(false);
    } finally {
      setBusy(false);
    }
  };

  if (env === "server") return null;

  const hint = (text: string) => (
    <p className="flex items-start gap-2 text-[13px] leading-relaxed text-muted-foreground">
      <BellOff className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {text}
    </p>
  );

  if (env === "insecure") return hint(t("notify_https_hint"));
  if (env === "ios-install") return hint(t("notify_ios_hint"));
  if (env === "unsupported") return hint(t("notify_unsupported"));
  if (env === "denied" || denied) return hint(t("notify_denied"));

  if (on) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[13px] font-medium text-foreground">
          <BellRing className="size-4 text-paint-ink" aria-hidden="true" />
          {t("notify_on")}
        </p>
        <Button variant="ghost" size="sm" className="h-11 text-muted-foreground sm:h-8" onClick={turnOff} disabled={busy}>
          {t("notify_off")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant="outline" className="h-11 w-full sm:w-auto sm:self-start" onClick={turnOn} disabled={busy || on === null}>
        {busy ? <Spinner data-icon="inline-start" /> : <Bell data-icon="inline-start" aria-hidden="true" />}
        {t("notify_button")}
      </Button>
      <p className="text-[13px] text-muted-foreground" role={failed ? "alert" : undefined}>
        {t(failed || "notify_explainer")}
      </p>
    </div>
  );
}
