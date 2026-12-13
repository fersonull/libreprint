"use client";

import { useEffect, useState } from "react";
import { RotateCw } from "lucide-react";

const TRIGGER = 70;

/**
 * Pull down from the top to reload, which fetches the latest shop list. Only in the installed app,
 * which has no reload button; a browser tab has its own.
 */
export function PullToRefresh() {
  const [pull, setPull] = useState(0);
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    const installed = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    if (!installed) return;
    const root = document.documentElement;
    root.style.overscrollBehaviorY = "contain"; // or Android adds its own refresh on top of this one
    let start: Touch | null = null;
    let distance = 0;

    const begin = (e: TouchEvent) => {
      start = e.touches.length === 1 && scrollY <= 0 ? e.touches[0] : null;
      distance = 0;
    };
    const move = (e: TouchEvent) => {
      if (!start) return;
      const dx = e.touches[0].clientX - start.clientX;
      const dy = e.touches[0].clientY - start.clientY;
      // Half speed, so it takes a deliberate pull. A sideways or two-finger gesture is not one.
      distance = e.touches.length === 1 && dy > Math.abs(dx) ? Math.min(dy / 2, 100) : 0;
      setPull(distance);
    };
    const end = (e: TouchEvent) => {
      start = null;
      if (e.type === "touchend" && distance >= TRIGGER) {
        setReloading(true);
        setPull(TRIGGER);
        location.reload();
      } else setPull(0);
      distance = 0;
    };

    addEventListener("touchstart", begin, { passive: true });
    addEventListener("touchmove", move, { passive: true });
    addEventListener("touchend", end);
    addEventListener("touchcancel", end);
    return () => {
      root.style.overscrollBehaviorY = "";
      removeEventListener("touchstart", begin);
      removeEventListener("touchmove", move);
      removeEventListener("touchend", end);
      removeEventListener("touchcancel", end);
    };
  }, []);

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center ${pull ? "" : "transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none"}`}
      style={{ transform: `translateY(${pull - 40}px)`, opacity: Math.min(pull / TRIGGER, 1) }}
      role={reloading ? "status" : undefined}
      aria-label={reloading ? "Loading" : undefined}
      aria-hidden={!reloading}
    >
      <span className={`flex size-10 items-center justify-center rounded-full bg-card shadow-md ${pull >= TRIGGER ? "text-paint-ink" : "text-muted-foreground"}`}>
        <RotateCw className={`size-5 ${reloading ? "animate-spin" : ""}`} style={reloading ? undefined : { transform: `rotate(${pull * 3}deg)` }} />
      </span>
    </div>
  );
}
