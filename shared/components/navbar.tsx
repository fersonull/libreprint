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

/**
 * The tab list, twice: plain, and again in the active colours, clipped to the active tab. Moving the
 * clip slides the highlight and recolours the text with it, in step.
 */
function Tabs({ items, currentPath }: { items: Item[]; currentPath: string }) {
  const group = useRef<HTMLDivElement>(null);
  const active = useRef<HTMLDivElement>(null);
  const placed = useRef(false);
  const at = useRef(0);

  useEffect(() => {
    const box = group.current;
    const lit = active.current;
    if (!box || !lit) return;

    const place = () => {
      const tab = box.querySelector<HTMLElement>('[aria-current="page"]');
      // A tab that is not shown (no room on a phone) has no width.
      const on = !!tab && tab.offsetWidth > 0;
      if (on) at.current = tab.offsetLeft;
      const left = at.current;
      const right = box.clientWidth - (on ? tab.offsetLeft + tab.offsetWidth : left);
      // No tab is current (the ticket page): the highlight closes where it was.
      if (!placed.current) lit.style.transition = "none";
      lit.style.clipPath = `inset(4px ${right}px 4px ${left}px round 9999px)`;
      if (!placed.current) {
        void lit.offsetWidth; // so the first place is a jump, not a slide in
        lit.style.transition = "";
        placed.current = true;
      }
    };

    place();
    const watch = new ResizeObserver(place);
    watch.observe(box);
    return () => watch.disconnect();
  }, [currentPath, items.length]);

  return (
    <div ref={group} className="relative flex items-center gap-0.5 rounded-full bg-field p-1">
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
      <div
        ref={active}
        aria-hidden="true"
        // Closed until placed, so the first paint never shows it across every tab.
        style={{ clipPath: "inset(4px 100% 4px 0 round 9999px)" }}
        className="pointer-events-none absolute inset-0 flex items-center gap-0.5 bg-primary p-1 text-primary-foreground transition-[clip-path] duration-250 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none"
      >
        {items.map(({ href, Icon, label, className = "inline-flex" }) => (
          <span key={href} className={`${className} ${ITEM}`}>
            <Content Icon={Icon} label={label} />
          </span>
        ))}
      </div>
    </div>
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

        <nav className="flex items-center gap-1.5" aria-label="Main">
          {!shop.noShop && <Tabs items={items} currentPath={staff} />}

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

const Hosted = createContext(false);

/** Wraps pages that sit under a header drawn once above them, so a Navbar inside them draws nothing. */
export function NavbarHosted({ children }: { children: React.ReactNode }) {
  return <Hosted.Provider value>{children}</Hosted.Provider>;
}

export function Navbar(props: NavbarProps) {
  return useContext(Hosted) ? null : <SiteNavbar {...props} />;
}
