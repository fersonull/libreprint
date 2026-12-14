import type { Metadata } from "next";
import { AdminApp } from "../../admin/app";

export const metadata: Metadata = { title: "Shop manager", robots: { index: false, follow: false } };

// One layout for every admin page, so signing in and unsaved changes carry across them.
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AdminApp>{children}</AdminApp>;
}
