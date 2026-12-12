import type { ReactNode } from "react";
import { Skeleton } from "@/shared/components/ui/skeleton";

/* Each one has the outline of the screen it stands in for, so nothing jumps when the content lands. */

function Loading({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div role="status" aria-label="Loading" className={`flex flex-col ${className}`}>
      {children}
    </div>
  );
}

export function UploadSkeleton() {
  return (
    <Loading className="gap-4">
      <Skeleton className="h-7 w-3/4 max-w-xs" />
      <Skeleton className="mb-4 h-4 w-44" />
      <Skeleton className="h-32" />
      <Skeleton className="h-64" />
    </Loading>
  );
}

export function QueueSkeleton() {
  return (
    <Loading className="gap-8">
      <Skeleton className="h-7 w-40" />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Skeleton className="h-13" />
        <Skeleton className="h-13" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="mb-1 h-4 w-24" />
        <Skeleton className="h-13" />
        <Skeleton className="h-13" />
        <Skeleton className="h-13" />
      </div>
    </Loading>
  );
}

export function TicketSkeleton() {
  return (
    <Loading className="gap-4">
      <Skeleton className="h-9 w-48 rounded-full" />
      <Skeleton className="h-72" />
      <Skeleton className="h-32" />
      <Skeleton className="h-20" />
    </Loading>
  );
}

export function FormSkeleton() {
  return (
    <Loading className="w-full max-w-sm gap-4">
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-11" />
      <Skeleton className="h-11" />
    </Loading>
  );
}

export function DashboardSkeleton() {
  return (
    <Loading className="gap-4">
      <Skeleton className="h-7 w-44" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-72" />
    </Loading>
  );
}
