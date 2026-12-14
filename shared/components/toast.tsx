"use client";

// Short messages that come and go by themselves. Call toast() from anywhere; render <Toaster /> once.
import { useSyncExternalStore } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/shared/lib/utils";

type Kind = "success" | "warning" | "error" | "info";
type Toast = { id: number; kind: Kind; message: string };

let toasts: Toast[] = [];
let next = 0;
const listeners = new Set<() => void>();
const NONE: Toast[] = [];

function set(list: Toast[]) {
  toasts = list;
  listeners.forEach((l) => l());
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const dismiss = (id: number) => set(toasts.filter((t) => t.id !== id));

export function toast(message: string, kind: Kind = "info") {
  const id = ++next;
  // The same message again replaces the old one, and only a few are shown at once.
  set([...toasts.filter((t) => t.message !== message).slice(-2), { id, kind, message }]);
  // Longer for bad news, which may need reading twice.
  setTimeout(() => dismiss(id), kind === "error" || kind === "warning" ? 8000 : 4000);
}

const ICONS = { success: CheckCircle2, warning: AlertTriangle, error: AlertTriangle, info: Info };
const TONES = { success: "text-paint-ink", warning: "text-foreground", error: "text-destructive", info: "text-muted-foreground" };

export function Toaster() {
  const list = useSyncExternalStore(subscribe, () => toasts, () => NONE);
  return (
    // Always in the page, so screen readers hear what appears in it.
    <div role="status" className="pointer-events-none fixed inset-x-0 top-16 z-60 flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:items-end sm:px-0">
      {list.map(({ id, kind, message }) => {
        const Icon = ICONS[kind];
        return (
          <div
            key={id}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-card py-3 pr-2 pl-4 text-sm text-foreground shadow-lg transition-[opacity,translate] duration-200 ease-out starting:-translate-y-2 starting:opacity-0 motion-reduce:transition-none"
          >
            <Icon className={cn("mt-0.5 size-4 shrink-0", TONES[kind])} aria-hidden="true" />
            <span className="min-w-0 flex-1 leading-relaxed break-words">{message}</span>
            <button type="button" onClick={() => dismiss(id)} aria-label="Dismiss" className="-my-1 rounded-full p-1.5 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
