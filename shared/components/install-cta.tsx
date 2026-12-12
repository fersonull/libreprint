"use client";

import { useState, useSyncExternalStore } from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useI18n } from "@/shared/lib/i18n";

/** Chrome's install event. The script in app/layout catches it, since it can fire before React is running. */
type InstallPrompt = Event & { prompt: () => Promise<unknown> };
declare global {
  interface Window {
    installPrompt?: InstallPrompt | null;
  }
}

const DISMISSED = "libreprint_install_dismissed";

/** "prompt" can install from a button; "ios" can only be told how; "none" is installed already or cannot. */
function installKind() {
  if (window.matchMedia("(display-mode: standalone)").matches) return "none";
  if (window.installPrompt) return "prompt";
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios && window.isSecureContext ? "ios" : "none";
}

function subscribe(changed: () => void) {
  window.addEventListener("installchange", changed);
  return () => window.removeEventListener("installchange", changed);
}

function wasDismissed() {
  try {
    return localStorage.getItem(DISMISSED) === "1";
  } catch {
    return false;
  }
}

/** Invites the customer to install the site. With `dismissible` it can be put away for good. */
export function InstallCta({ dismissible = false, className = "" }: { dismissible?: boolean; className?: string }) {
  const { t } = useI18n();
  const kind = useSyncExternalStore(subscribe, installKind, () => "none");
  const [closed, setClosed] = useState(false);

  if (kind === "none" || (dismissible && (closed || wasDismissed()))) return null;

  const install = async () => {
    const prompt = window.installPrompt;
    // The browser lets each event be used once.
    window.installPrompt = null;
    await prompt?.prompt();
    window.dispatchEvent(new Event("installchange"));
  };

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISSED, "1");
    } catch {
      // Storage blocked: it stays away for this visit only.
    }
    setClosed(true);
  };

  return (
    <aside aria-label={t("install_title")} className={`flex items-center gap-3 rounded-xl bg-card py-3 pr-2 pl-4 ${className}`}>
      <Download className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{t("install_title")}</p>
        <p className="text-[13px] text-pretty text-muted-foreground">{t(kind === "ios" ? "install_ios" : "install_body")}</p>
      </div>
      {kind === "prompt" && (
        <Button type="button" className="h-11" onClick={install}>
          {t("install_button")}
        </Button>
      )}
      {dismissible && (
        <Button type="button" variant="ghost" size="icon" className="size-11" onClick={dismiss} aria-label={t("install_dismiss")}>
          <X aria-hidden="true" />
        </Button>
      )}
    </aside>
  );
}
