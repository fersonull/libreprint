import type { Metadata } from "next";
import { AboutPage } from "@/features/about";

export const metadata: Metadata = {
  title: "About · libreprint",
  description: "How libreprint works, how customers upload and install it, and how print shops set it up.",
};

export default function Page() {
  return <AboutPage />;
}
