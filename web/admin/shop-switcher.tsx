"use client";

import { usePathname, useRouter } from "next/navigation";
import { useSidebarStore } from "@/features/staff/shell/sidebar-store";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import type { ShopEntry } from "../shop-list";

/** Moves to the same page of another shop. */
export function ShopSwitcher({ shops, current }: { shops: ShopEntry[]; current: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const closeMobile = useSidebarStore((s) => s.closeMobile);

  return (
    <Select
      value={current}
      onValueChange={(id) => {
        closeMobile();
        router.push(`${pathname}?id=${encodeURIComponent(id)}`);
      }}
    >
      <SelectTrigger className="w-full min-w-0" aria-label="Switch shop">
        <SelectValue placeholder="Choose a shop" />
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        {/* The highlight already marks the choice; the list would cut the outline off. */}
        {shops.map((shop) => (
          <SelectItem key={shop.id} value={shop.id} data-bare>
            {shop.name}
            {shop.hidden && <span className="text-muted-foreground"> · hidden</span>}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
