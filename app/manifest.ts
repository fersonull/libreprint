import type { MetadataRoute } from "next";
import { PRINTABLE_SHARE_ACCEPT } from "@/shared/lib/printable-files";

// Lets phones install the site; iPhones only allow push notifications for installed web apps.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "libreprint",
    short_name: "libreprint",
    description: "Send documents to the print shop counter and track them live.",
    start_url: "/upload",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
    share_target: {
      action: "/share-target",
      method: "POST",
      enctype: "multipart/form-data",
      params: {
        files: [
          {
            name: "files",
            accept: PRINTABLE_SHARE_ACCEPT,
          },
        ],
      },
    },
  };
}
