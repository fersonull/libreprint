import type { ComponentType, ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

/** What a list shows when it has nothing: a drawing, what is missing, and what happens next. */
export function EmptyState({
  art: Art,
  title,
  hint,
  children,
  className,
}: {
  art?: ComponentType<{ className?: string }>;
  title: string;
  hint?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-1.5 px-6 py-10 text-center", className)}>
      {Art && <Art className="mb-2 h-20 w-auto" />}
      <p className="text-sm font-medium text-foreground">{title}</p>
      {hint && <p className="max-w-xs text-sm text-pretty text-muted-foreground">{hint}</p>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}
