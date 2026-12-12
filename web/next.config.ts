import path from "path";
import type { NextConfig } from "next";

// The static customer site. Build it with: bun scripts/build-site.ts
const nextConfig: NextConfig = {
  output: "export",
  turbopack: {
    // Pages reuse ../features and ../shared.
    root: path.resolve(__dirname, ".."),
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
