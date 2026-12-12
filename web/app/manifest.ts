import type { MetadataRoute } from "next";
import manifest from "@/app/manifest";

export const dynamic = "force-static";

export default function siteManifest(): MetadataRoute.Manifest {
  return { ...manifest(), start_url: "/" };
}
