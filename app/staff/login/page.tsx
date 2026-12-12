import { Suspense } from "react";
import { Navbar } from "@/shared/components/navbar";
import { FormSkeleton } from "@/shared/components/skeletons";
import { LoginForm } from "@/features/auth";

export default function StaffLoginPage() {
  return (
    <div className="flex min-h-screen flex-col text-foreground">
      <Navbar currentPath="/staff/login" isStaff />

      <main className="flex flex-1 items-start justify-center px-4 pt-10 pb-16 sm:items-center sm:pt-0">
        <Suspense fallback={<FormSkeleton />}>
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
