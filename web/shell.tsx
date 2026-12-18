"use client";

import { Activity, Suspense, useState, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { NavbarHosted, SiteNavbar } from "@/shared/components/navbar";
import { ForAnyShop, ShopIdProvider, Waiting } from "./shop";
import { HomeView } from "./views/home";
import { AboutView } from "./views/about";
import { HowToView } from "./views/how-to";
import { QueueTab } from "./views/queue";
import { SettingsView } from "./views/settings";
import { TicketTab } from "./views/ticket";
import { UploadView } from "./views/upload";

const VIEWS = {
  "/": HomeView,
  "/upload": UploadView,
  "/queue": QueueTab,
  "/ticket": TicketTab,
  "/how-to": HowToView,
  "/about": AboutView,
  "/settings": SettingsView,
} as const;
type Path = keyof typeof VIEWS;

// The header's height, which each page used to include in its own full-screen height.
const BELOW_HEADER = "[&>*]:min-h-[calc(100dvh-4rem)]";

function Customer({ path }: { path: Path }) {
  const param = useSearchParams().get("shop") ?? "";
  const [shop, setShop] = useState(param);
  const [seen, setSeen] = useState<Path[]>([path]);

  // Where the customer is going is a view; where they have been stays. The list has no ?shop=, so it keeps the last.
  if (!seen.includes(path)) setSeen([...seen, path]);
  if (path !== "/" && param !== shop) setShop(param);

  return (
    <ShopIdProvider value={shop}>
      {/* One header for every page, so the highlight can slide from tab to tab. */}
      {path !== "/" && (
        <ForAnyShop>
          <SiteNavbar currentPath={path} />
        </ForAnyShop>
      )}
      <NavbarHosted>
        {seen.map((view) => {
          const View = VIEWS[view];
          return (
            // Hidden, not unmounted: what was typed and chosen is still there when they come back.
            <Activity key={view} mode={view === path ? "visible" : "hidden"}>
              <div className={view === "/" ? undefined : BELOW_HEADER}>
                <View />
              </div>
            </Activity>
          );
        })}
      </NavbarHosted>
    </ShopIdProvider>
  );
}

/** The customer site is one page: the address picks which view shows, and the rest wait behind it. */
export function Shell({ children }: { children: ReactNode }) {
  const path = (usePathname() || "/").replace(/\/+$/, "") || "/";
  // The admin pages and anything unknown draw themselves.
  if (!(path in VIEWS)) return children;
  return (
    // For the address, which the exported HTML cannot know.
    <Suspense fallback={<Waiting />}>
      <Customer path={path as Path} />
    </Suspense>
  );
}
