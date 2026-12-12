import type { NextConfig } from "next";

// The one other site allowed to call the customer APIs, e.g. https://your-site.vercel.app (read at build time).
const siteOrigin = process.env.SITE_ORIGIN?.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // Staff APIs and uploaded files are deliberately not listed. No proxy.ts here: it would truncate large uploads.
  async headers() {
    if (!siteOrigin) return [];
    const cors = [
      { key: "Access-Control-Allow-Origin", value: siteOrigin },
      { key: "Access-Control-Allow-Methods", value: "GET, POST, DELETE" },
      { key: "Access-Control-Allow-Headers", value: "content-type, skip_zrok_interstitial" },
    ];
    return ["/api/upload", "/api/queue", "/api/tickets/:id", "/api/tickets/:id/push"].map((source) => ({ source, headers: cors }));
  },
  // Next blocks dev assets requested through the laptop's LAN IP unless its hostname is allowed.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
  serverExternalPackages: ["bun:sqlite", "node:sqlite"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
