import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminApp } from "../../admin/app";

export const metadata: Metadata = { title: "Shop manager", robots: { index: false, follow: false } };

// One layout for every admin page, so signing in and unsaved changes carry across them.
export default function Layout({ children }: { children: React.ReactNode }) {
  // The manager reads ?id=, which a static page only knows in the browser.
  return (
    <Suspense>
      <AdminApp>{children}</AdminApp>
    </Suspense>
  );
}
