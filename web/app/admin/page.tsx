import type { Metadata } from "next";
import { Admin } from "../../admin";

export const metadata: Metadata = { title: "Shop manager", robots: { index: false, follow: false } };

export default function Page() {
  return <Admin />;
}
