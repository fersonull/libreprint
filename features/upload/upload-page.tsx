"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Navbar } from "@/shared/components/navbar";
import { InstallCta } from "@/shared/components/install-cta";
import { useI18n } from "@/shared/lib/i18n";
import { useShop } from "@/shared/lib/shop";
import { UploadForm } from "./upload-form";

/** `before` renders above the title and `after` under the form; the route fills it (e.g. the ticket lookup) so upload stays independent. */
export function UploadPage({ before, after }: { before?: ReactNode; after?: ReactNode }) {
  const { t } = useI18n();
  const { howToHref } = useShop();

  return (
    // pb-28 on phones keeps the page's end clear of the form's fixed submit bar
    <div className="flex min-h-dvh flex-col pb-28 lg:pb-0">
      <Navbar currentPath="/upload" isStaff={false} />

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-8 pb-12 sm:px-6 sm:pt-12 lg:max-w-6xl">
        {before}
        <header className="mb-6 sm:mb-8">
          <h1 className="text-[22px] font-[650] tracking-[-0.02em] text-balance text-foreground">
            {t("upload_title")}
          </h1>
          <Link href={howToHref} className="mt-1 inline-block py-1 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
            {t("howto_new")}
          </Link>
        </header>

        <InstallCta dismissible className="mb-4 lg:max-w-2xl" />
        <UploadForm />
        {after}
      </main>
    </div>
  );
}
