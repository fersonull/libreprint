"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Re-renders the current Server Component page on an interval so queues stay
 * live. router.refresh keeps client state (search text, scroll) intact.
 * Pages that fetch their own data pass `onTick` instead.
 */
export function LiveRefresh({ seconds = 5, onTick }: { seconds?: number; onTick?: () => void }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") (onTick ?? router.refresh)();
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds, onTick]);

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground" title={`Updates every ${seconds}s`}>
      <span className="relative flex size-2" aria-hidden="true">
        <span className="absolute inline-flex size-full rounded-full bg-paint opacity-60 animate-pulse-subtle" />
        <span className="relative inline-flex size-2 rounded-full bg-paint" />
      </span>
      Live
    </span>
  );
}
