import type { Metadata, Viewport } from "next";
import { Instrument_Sans } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/shared/lib/theme";
import { I18nProvider } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

const instrumentSans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "libreprint — Local Document Print Queue",
  description: "Upload documents, receive a paper claim ticket, and track print status in real-time.",
  applicationName: "libreprint",
  appleWebApp: { capable: true, title: "libreprint" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

/* Apply the saved theme before first paint so dark mode never flashes light. */
const themeScript = `(function(){try{var t=localStorage.getItem("libreprint_theme");var d=t==="dark"||((!t||t==="system")&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

/* The worker makes the site installable and shows an offline screen instead of the browser's error.
   The install event is kept for InstallCta, because it can fire before React is running. */
const workerScript = `if("serviceWorker" in navigator)addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})});addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.installPrompt=e;dispatchEvent(new Event("installchange"))});addEventListener("appinstalled",function(){window.installPrompt=null;dispatchEvent(new Event("installchange"))})`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={cn("antialiased font-sans", instrumentSans.variable)}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: workerScript }} />
      </head>
      <body className="min-h-screen">
        <ThemeProvider>
          <I18nProvider>{children}</I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
