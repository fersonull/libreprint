"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LibrePrintLogo } from "./logo";
import { useI18n } from "@/shared/lib/i18n";
import { useShop } from "@/shared/lib/shop";
import { CircleHelp, ListOrdered, Settings, Shield, UploadCloud, type LucideIcon } from "lucide-react";

interface NavbarProps {
  currentPath?: string;
  isStaff?: boolean;
}

type Item = { href: string; path: string; Icon: LucideIcon; label: string; className?: string };

// Both lists lay out identically, so the one clipped to the active tab sits exactly over the other.
const ITEM = "h-8 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold sm:px-3";

function Content({ Icon, label }: Pick<Item, "Icon" | "label">) {
  return (
    <>
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">{label}</span>
      <span className="sr-only sm:hidden">{label}</span>
    </>
  );
}

const GEAR = "inline-flex size-10 items-center justify-center rounded-full";

/**
 * The tabs and the settings button, drawn twice: plain, and again in the active colours, clipped to
 * the active one. Moving the clip slides one highlight from tab to tab, and on to the button, with
 * the text recoloured in step.
 */
function Controls({ items, currentPath, settings, showTabs }: { items: Item[]; currentPath: string; settings: Item; showTabs: boolean }) {
  const { t } = useI18n();
  const nav = useRef<HTMLElement>(null);
  const lit = useRef<HTMLDivElement>(null);
  const placed = useRef(false);
  const rect = useRef({ top: 0, left: 0, width: 0, height: 0 });

  useEffect(() => {
    const box = nav.current;
    const glow = lit.current;
    if (!box || !glow) return;

    const place = () => {
      const on = box.querySelector<HTMLElement>('[aria-current="page"]');
      // A tab that is not shown (no room on a phone) has no width.
      const shown = !!on && on.offsetWidth > 0;
      if (shown) rect.current = { top: on.offsetTop, left: on.offsetLeft, width: on.offsetWidth, height: on.offsetHeight };
      const { top, left, width, height } = rect.current;
      if (!placed.current) glow.style.transition = "none";
      glow.style.clipPath = `inset(${top}px ${box.clientWidth - left - width}px ${box.clientHeight - top - height}px ${left}px round 9999px)`;
      // No page here is a control (the ticket page): it fades where it stood, instead of shrinking to a line.
      glow.style.opacity = shown ? "1" : "0";
      if (!placed.current) {
        void glow.offsetWidth; // so the first place is a jump, not a slide in
        glow.style.transition = "";
        placed.current = true;
      }
    };

    place();
    const watch = new ResizeObserver(place);
    watch.observe(box);
    return () => watch.disconnect();
  }, [currentPath, showTabs, items.length]);

  const settingsOn = currentPath === "/settings";
  return (
    <nav ref={nav} className="relative flex items-center gap-1.5" aria-label="Main">
      {showTabs && (
        <div className="flex items-center gap-0.5 rounded-full bg-field p-1">
          {items.map(({ href, path, Icon, label, className = "inline-flex" }) => (
            <Link
              key={href}
              href={href}
              aria-current={path === currentPath ? "page" : undefined}
              className={`${className} ${ITEM} text-muted-foreground transition-colors hover:text-foreground`}
            >
              <Content Icon={Icon} label={label} />
            </Link>
          ))}
        </div>
      )}
      <Link
        href={settings.href}
        aria-label={t("settings_title")}
        title={t("settings_title")}
        aria-current={settingsOn ? "page" : undefined}
        className={`${GEAR} bg-field text-foreground transition-opacity hover:opacity-85`}
      >
        <Settings className="h-4 w-4" aria-hidden="true" />
      </Link>

      <div
        ref={lit}
        aria-hidden="true"
        // Closed until placed, so the first paint never shows it across everything.
        style={{ clipPath: "inset(0 100% 0 0 round 9999px)", opacity: 0 }}
        className="pointer-events-none absolute inset-0 flex items-center gap-1.5 bg-primary text-primary-foreground transition-[clip-path,opacity] duration-250 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none"
      >
        {showTabs && (
          <div className="flex items-center gap-0.5 p-1">
            {items.map(({ href, Icon, label, className = "inline-flex" }) => (
              <span key={href} className={`${className} ${ITEM}`}>
                <Content Icon={Icon} label={label} />
              </span>
            ))}
          </div>
        )}
        <span className={GEAR}>
          <Settings className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
    </nav>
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

/** The header, which never has to be redrawn per page. */
export function SiteNavbar({ currentPath = "/upload", isStaff = false }: NavbarProps) {
  const { t } = useI18n();
  const shop = useShop();
  const hidden = useScrollingDown();

  const items: Item[] = [
    { href: shop.uploadHref, path: "/upload", Icon: UploadCloud, label: t("upload_nav") },
    { href: shop.queueHref, path: "/queue", Icon: ListOrdered, label: t("queue_nav") },
    // No room beside the logo on phones; the upload page links to the guide there.
    { href: shop.howToHref, path: "/how-to", Icon: CircleHelp, label: t("howto_nav"), className: "hidden sm:inline-flex" },
  ];
  if (isStaff) items.push({ href: "/staff/dashboard", path: "/staff", Icon: Shield, label: t("staff_nav") });
  const staff = currentPath.startsWith("/staff") ? "/staff" : currentPath;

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

        <Controls items={items} currentPath={staff} settings={{ href: shop.settingsHref, path: "/settings", Icon: Settings, label: t("settings_title") }} showTabs={!shop.noShop} />
      </div>
    </header>
  );
}

const Hosted = createContext(false);

/** Wraps pages that sit under a header drawn once above them, so a Navbar inside them draws nothing. */
export function NavbarHosted({ children }: { children: React.ReactNode }) {
  return <Hosted.Provider value>{children}</Hosted.Provider>;
}

export function Navbar(props: NavbarProps) {
  return useContext(Hosted) ? null : <SiteNavbar {...props} />;
}
