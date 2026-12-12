"use client";

import { FindTicketForm } from "@/features/ticket";
import { UploadPage } from "@/features/upload";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { useI18n } from "@/shared/lib/i18n";
import type { Shop } from "@/shared/lib/shop";
import { ForShop, useOnline } from "../../shop";

function Upload({ shop }: { shop: Shop }) {
  const { t } = useI18n();
  const { online } = useOnline(shop);

  return (
    <>
      {/* Said up front, so nobody fills in the form for a closed shop. */}
      {online === false && (
        <Alert variant="destructive" className="mx-auto mt-3 w-[calc(100%-2rem)] max-w-2xl">
          <AlertDescription>{t("shop_unreachable")}</AlertDescription>
        </Alert>
      )}
      <UploadPage after={<FindTicketForm />} />
    </>
  );
}

export default function Page() {
  return <ForShop>{(shop) => <Upload shop={shop} />}</ForShop>;
}
