import type { MetadataRoute } from "next";
import manifest from "@/app/manifest";

export const dynamic = "force-static";

export default function siteManifest(): MetadataRoute.Manifest {
  const base = manifest();
  return {
    ...base,
    start_url: "/",
    share_target: base.share_target ? { ...base.share_target, action: "/share-target?site=1" } : undefined,
  };
}
