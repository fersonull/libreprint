"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Printer, Inbox, UploadCloud, ChevronRight, ImageIcon } from "lucide-react";
import { useI18n } from "@/shared/lib/i18n";
import { ThemeToggle, LanguageToggle } from "@/shared/components/controls";
import { DashboardShell, type NavItem } from "./dashboard-shell";
import { StaffAlerts, stopStaffAlerts } from "./staff-alerts";

const NAV: NavItem[] = [
  { title: "Overview", href: "/staff/dashboard", icon: LayoutDashboard, exact: true },
  { title: "Print desk", href: "/staff/dashboard/print-desk", icon: Printer },
  { title: "Transactions", href: "/staff/dashboard/transactions", icon: Inbox },
  { title: "Poster", href: "/staff/dashboard/poster", icon: ImageIcon },
];

function Crumb({ pathname }: { pathname: string }) {
  const current = NAV.find((item) => item.href !== "/staff/dashboard" && pathname.startsWith(item.href));
  const isTicket = !current && pathname !== "/staff/dashboard";
  const label = current?.title ?? (isTicket ? "Ticket" : "Overview");
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
      <span className="hidden text-muted-foreground sm:inline">Staff</span>
      <ChevronRight className="hidden size-3.5 text-muted-foreground sm:block" aria-hidden="true" />
      {isTicket ? (
        <>
          <Link href="/staff/dashboard/print-desk" className="whitespace-nowrap text-muted-foreground hover:text-foreground">
            Print desk
          </Link>
          <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
        </>
      ) : null}
      <span className="truncate font-medium text-foreground" aria-current="page">
        {label}
      </span>
    </nav>
  );
}

export function StaffShell({ children, vapidPublicKey }: { children: ReactNode; vapidPublicKey: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useI18n();

  const signOut = async () => {
    // While still signed in, so a signed-out device stops hearing about customers.
    await stopStaffAlerts().catch(console.error);
    await fetch("/api/staff/auth", { method: "DELETE" });
    router.push("/staff/login");
    router.refresh();
  };

  return (
    <DashboardShell
      nav={[...NAV, { title: t("upload_nav"), href: "/upload", icon: UploadCloud, exact: true }]}
      navLabel="Staff"
      home="/staff/dashboard"
      crumb={<Crumb pathname={pathname} />}
      actions={<StaffAlerts vapidPublicKey={vapidPublicKey} />}
      toggles={
        <>
          <LanguageToggle />
          <ThemeToggle />
        </>
      }
      signOutLabel={t("sign_out")}
      onSignOut={signOut}
    >
      {children}
    </DashboardShell>
  );
}
