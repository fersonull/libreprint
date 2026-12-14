# Customer site: design

Status: built, not deployed.

## Goal

Customers open one public site without being on the shop's Wi-Fi. The shop computer still runs the app and is the only place documents are saved.

## Shape

```
Customer's browser ── pages ──> static site (web/, on Vercel)
        └── files and status ──> https://<shop-name>.shares.zrok.io ──> shop PC (today's app)
```

No domain or database. The only server code outside the shop is in `api/`: the shop list, and requests to be listed.

- **Site:** static pages for choosing a shop, upload, ticket and queue, built from the same components as the shop app. The shops are managed at `/admin` and stored in a private Vercel Blob file; `web/shops.ts` is the list it starts with and the fallback.
- **Shop app:** allows one other origin (`SITE_ORIGIN`) to call the upload, ticket, push and queue APIs. Staff APIs and files stay same-origin.
- **zrok:** requests carry `skip_zrok_interstitial`, so customers don't meet the warning page.
- **Live status:** the site polls every 6 seconds; a browser's EventSource cannot send that header.
- **Notifications:** one service worker registration per shop, so each shop keeps its own push key.
- **Rate limits:** zrok keeps any address headers a visitor sends and appends the real address and its own private one, so limits use the last public entry of `x-forwarded-for` (checked 2026-12-12).

## Adding a shop

1. Create a zrok account for the shop, enable it on the shop PC and reserve a name.
2. Set `LIBREPRINT_ZROK_NAME` to that name, `SITE_ORIGIN` and a strong `STAFF_PASSWORD`.
3. The shop asks to be listed (`libreprint shop`); approve it, or add it by hand, at `/admin`. Hidden shops leave the list but keep their ID, so old tickets still work. A hidden shop, or one that asked to go (`libreprint remove`), can be deleted for good.

## Limits

- zrok's free plan caps daily transfer (5 GB when last checked).
- A ticket belongs to one shop. The site cannot find a code without knowing the shop.
- The shop's own address still works on its own, and shows zrok's warning page there.
