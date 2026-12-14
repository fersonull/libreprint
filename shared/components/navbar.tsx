"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LibrePrintLogo } from "./logo";
import { useI18n } from "@/shared/lib/i18n";
import { useShop } from "@/shared/lib/shop";
import { CircleHelp, ListOrdered, Settings, Shield, UploadCloud } from "lucide-react";

interface NavbarProps {
  currentPath?: string;
  isStaff?: boolean;
}

function NavLink({ href, active, className = "inline-flex", children }: { href: string; active: boolean; className?: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`${className} h-8 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold transition-colors sm:px-3 ${
        active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </Link>
  );
}

/** True while the reader is scrolling down, below the header's own height. */
function useScrollingDown() {
  const [down, setDown] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      // Clamped so the rubber-band bounce at either end does not count as a change of direction.
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.min(Math.max(window.scrollY, 0), max);
      if (y !== last) setDown(y > last && y > 64);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return down;
}

export function Navbar({ currentPath = "/upload", isStaff = false }: NavbarProps) {
  const { t } = useI18n();
  const shop = useShop();
  const hidden = useScrollingDown();

  return (
    <header
      // Out of the way while reading down; back on the first scroll up, or when something in it has keyboard focus.
      className={`sticky top-0 z-40 w-full bg-background/90 backdrop-blur-md transition-transform duration-150 ease-out focus-within:translate-y-0 motion-reduce:transition-none ${
        hidden ? "-translate-y-full" : ""
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href={shop.uploadHref} className="flex items-center gap-2 rounded-full">
          <LibrePrintLogo size={26} />
        </Link>

        <nav className="flex items-center gap-1.5" aria-label="Main">
          {!shop.noShop && (
          <div className="flex items-center gap-0.5 rounded-full bg-field p-1">
          <NavLink href={shop.uploadHref} active={currentPath === "/upload"}>
            <UploadCloud className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t("upload_nav")}</span>
            <span className="sr-only sm:hidden">{t("upload_nav")}</span>
          </NavLink>

          <NavLink href={shop.queueHref} active={currentPath === "/queue"}>
            <ListOrdered className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t("queue_nav")}</span>
            <span className="sr-only sm:hidden">{t("queue_nav")}</span>
          </NavLink>

          {/* No room beside the logo on phones; the upload page links to the guide there. */}
          <NavLink href={shop.howToHref} active={currentPath === "/how-to"} className="hidden sm:inline-flex">
            <CircleHelp className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t("howto_nav")}</span>
                      </NavLink>

          {isStaff && (
            <NavLink href="/staff/dashboard" active={currentPath.startsWith("/staff")}>
              <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{t("staff_nav")}</span>
            </NavLink>
          )}
          </div>
          )}

          <Link
            href={shop.settingsHref}
            aria-label={t("settings_title")}
            title={t("settings_title")}
            aria-current={currentPath === "/settings" ? "page" : undefined}
            className={`inline-flex size-10 items-center justify-center rounded-full transition-colors ${
              currentPath === "/settings" ? "bg-primary text-primary-foreground" : "bg-field text-foreground hover:opacity-85"
            }`}
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </Link>
        </nav>
      </div>
    </header>
  );
}
