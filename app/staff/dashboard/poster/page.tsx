import { headers } from "next/headers";
import { PosterEditor } from "@/features/staff";
import { posterDefaults } from "@/features/staff/server";

export default async function PosterPage() {
  return <PosterEditor defaults={await posterDefaults((await headers()).get("host") ?? "")} />;
}
