import React from "react";

export type PrintStatus = "queued" | "printing" | "done" | "cancelled";

interface StatusBadgeProps {
  status: PrintStatus | string;
  size?: "sm" | "md" | "lg";
  className?: string;
  /** Overrides the English label, e.g. with a translation. */
  label?: string;
}

export function StatusBadge({ status, size = "md", className = "", label }: StatusBadgeProps) {
  const normStatus = (status || "queued").toLowerCase() as PrintStatus;

  const config = {
    queued: { label: "Queued", dot: "bg-muted-foreground", tone: "bg-field text-foreground", isPulse: false },
    printing: { label: "Printing", dot: "bg-paint", tone: "bg-field text-foreground", isPulse: true },
    // ready for pickup is the one thing worth painting
    done: { label: "Done", dot: "bg-black", tone: "bg-paint text-black", isPulse: false },
    cancelled: { label: "Cancelled", dot: "bg-destructive", tone: "bg-field text-destructive", isPulse: false },
  }[normStatus] || {
    label: normStatus,
    dot: "bg-muted-foreground",
    tone: "bg-field text-muted-foreground",
    isPulse: false,
  };

  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs gap-1.5",
    md: "px-2.5 py-1 text-xs font-medium gap-1.5",
    lg: "px-3 py-1.5 text-sm font-medium gap-2",
  }[size];

  const dotSize = size === "lg" ? "w-2.5 h-2.5" : "w-2 h-2";

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${config.tone} ${sizeClasses} ${className}`}
    >
      <span
        className={`rounded-full shrink-0 ${config.dot} ${dotSize} ${
          config.isPulse ? "animate-pulse-subtle" : ""
        }`}
        aria-hidden="true"
      />
      <span>{label ?? config.label}</span>
    </span>
  );
}
