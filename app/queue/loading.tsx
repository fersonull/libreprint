import { Navbar } from "@/shared/components/navbar";
import { QueueSkeleton } from "@/shared/components/skeletons";

export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col text-foreground">
      <Navbar currentPath="/queue" />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-8 pb-12 sm:px-6 sm:pt-12">
        <QueueSkeleton />
      </main>
    </div>
  );
}
