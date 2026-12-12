import { Navbar } from "@/shared/components/navbar";
import { TicketSkeleton } from "@/shared/components/skeletons";

export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col text-foreground">
      <Navbar currentPath="/ticket" />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-5 pb-12 sm:pt-8">
        <TicketSkeleton />
      </main>
    </div>
  );
}
