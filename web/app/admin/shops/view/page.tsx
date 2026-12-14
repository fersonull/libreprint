import { Suspense } from "react";
import { ShopPage } from "../../../../admin/shop-page";

// The shop is named in ?id=: a static site cannot make a page for each one.
export default function Page() {
  return (
    <Suspense>
      <ShopPage />
    </Suspense>
  );
}
