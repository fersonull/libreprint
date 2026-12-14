"use client";

// The sidebar and header around a dashboard: the staff pages and the site's shop manager.
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, PanelLeftClose, PanelLeft } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { LibrePrintLogo } from "@/shared/components/logo";
import { Button } from "@/shared/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/shared/components/ui/tooltip";
import { useSidebarStore } from "./sidebar-store";

export type NavItem = { title: string; href: string; icon: typeof LogOut; exact?: boolean; badge?: number };

/** Shows the label as a tooltip only while the sidebar is collapsed to icons. */
function SideTip({ label, show, children }: { label: string; show: boolean; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      {show && (
        <TooltipContent side="right" sideOffset={8} className="hidden md:block">
          {label}
        </TooltipContent>
      )}
    </Tooltip>
  );
}

export function DashboardShell({ nav, navLabel, brand, home, crumb, actions, toggles, signOutLabel, onSignOut, children }: {
  nav: NavItem[];
  navLabel: string;
  /** In place of the logo at the top of the sidebar. */
  brand?: ReactNode;
  home: string;
  crumb: ReactNode;
  /** Beside the breadcrumb, at the right of the header. */
  actions?: ReactNode;
  /** Theme and language switches: in the sidebar, and in the header on a phone. */
  toggles: ReactNode;
  signOutLabel: string;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const collapsed = useSidebarStore((s) => s.isCollapsed);
  const mobileOpen = useSidebarStore((s) => s.isMobileOpen);
  const toggleCollapsed = useSidebarStore((s) => s.toggleCollapsed);
  const openMobile = useSidebarStore((s) => s.openMobile);
  const closeMobile = useSidebarStore((s) => s.closeMobile);

  // Collapsing is a desktop preference; the mobile drawer always shows labels.
  const label = collapsed ? "md:sr-only" : "";

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex min-h-screen bg-background text-foreground">
        {mobileOpen && <div onClick={closeMobile} className="fixed inset-0 z-40 bg-black/60 md:hidden" aria-hidden="true" />}

        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-sidebar transition-[width,translate] duration-200 md:sticky md:top-0 md:h-dvh md:translate-x-0",
            collapsed && "md:w-16",
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className={cn("flex h-14 items-center justify-between gap-2 px-4", collapsed && "md:justify-center md:px-0")}>
            {brand ? (
              <div className={cn("min-w-0 flex-1", collapsed && "md:hidden")}>{brand}</div>
            ) : (
              <Link href={home} className={cn("flex items-center overflow-hidden", collapsed && "md:hidden")}>
                <LibrePrintLogo size={24} showText />
              </Link>
            )}
            <SideTip label="Expand sidebar" show={collapsed}>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={toggleCollapsed}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                aria-expanded={!collapsed}
                className="hidden text-muted-foreground md:inline-flex"
              >
                {collapsed ? <PanelLeft /> : <PanelLeftClose />}
              </Button>
            </SideTip>
          </div>

          <nav className="flex flex-1 flex-col gap-1 px-3 py-3" aria-label={navLabel}>
            {nav.map(({ title, href, icon: Icon, exact, badge }) => {
              const path = href.split("?")[0];
              const active = exact ? pathname === path : pathname.startsWith(path);
              return (
                <SideTip key={href} label={title} show={collapsed}>
                  <Link
                    href={href}
                    onClick={closeMobile}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-11 shrink-0 items-center gap-3 rounded-full px-4 text-sm font-semibold transition-colors",
                      collapsed && "md:justify-center md:px-0",
                      active
                        ? "bg-sidebar-primary text-sidebar-primary-foreground"
                        : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className={label}>{title}</span>
                    {!!badge && (
                      <span className={cn("ml-auto rounded-full bg-paint px-2 py-0.5 text-[11px] font-semibold text-black tabular-nums", collapsed && "md:hidden")}>
                        {badge}
                      </span>
                    )}
                  </Link>
                </SideTip>
              );
            })}
          </nav>

          <div className="flex flex-col gap-2 border-t p-3">
            <div className={cn("flex items-center gap-0.5 px-1", collapsed && "md:hidden")}>
              {toggles}
            </div>
            <SideTip label={signOutLabel} show={collapsed}>
              <button
                type="button"
                onClick={onSignOut}
                className={cn(
                  "flex h-11 w-full items-center gap-3 rounded-full px-4 text-sm font-semibold text-muted-foreground transition-colors outline-none hover:bg-sidebar-accent hover:text-destructive focus-visible:ring-3 focus-visible:ring-ring/50",
                  collapsed && "md:justify-center md:px-0"
                )}
              >
                <LogOut className="size-4 shrink-0" aria-hidden="true" />
                <span className={label}>{signOutLabel}</span>
              </button>
            </SideTip>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 bg-background/90 px-4 backdrop-blur-md sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <Button variant="ghost" size="icon" onClick={openMobile} aria-label="Open menu" className="-ml-2 md:hidden">
                <PanelLeft />
              </Button>
              {crumb}
            </div>
            <div className="flex items-center gap-1">
              {actions}
              <div className="flex items-center gap-1 md:hidden">{toggles}</div>
            </div>
          </header>
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8 sm:py-8">{children}</main>
        </div>
      </div>
    </TooltipProvider>
  );
}
