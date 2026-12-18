<p align="center">
  <img src="docs/banner.svg" alt="libreprint: a local print queue for walk-in print shops" width="100%">
</p>

**libreprint** replaces "send it to our Facebook page and wait" with a print queue that runs on the shop's own computer. Customers upload documents from their phones over the shop's Wi-Fi, get a paper-style claim ticket with a code like `PQ-481920`, and watch it live until it's ready. Staff see one queue, preview and print each file, and mark it done.

No customer accounts, no cloud: files and the database stay on the shop's machine.

## What it does

**For customers**
- Upload printable files — PDF, Word/Excel/PowerPoint, OpenDocument, iWork, plain text, and images (50 MB per file, 100 MB per ticket).
- Set paper size, orientation, colour, sides, copies, page ranges and a note for each file, with a live sheet preview.
- Get a claim ticket and follow its status live: queued, printing, ready for pickup.
- Save the ticket as an image (with how-to-use steps) to show at the counter.
- Find a ticket again by its code.
- English and Filipino (more languages can be machine-translated offline), light and dark mode.

**For staff** (signed in with a shared password)
- **Overview:** what's queued, printing and recently finished, plus daily activity.
- **Print desk:** the live queue with search, filters and pagination.
- **Ticket workspace:** preview each document, open and print it, mark it done or cancel it. Updates live when someone else changes the ticket.
- **Transactions:** every ticket ever submitted, searchable, with CSV export.

## Getting started

Requires [Bun](https://bun.sh) 1.4 or newer. The database is SQLite through `bun:sqlite`, falling back to `node:sqlite` on Node.js.

```bash
bun install
bun run dev
```

The dev server listens on all network interfaces, so phones on the same Wi-Fi can open `http://<this-computer's-IP>:1729`.

| Page | URL |
|---|---|
| Customer upload | `/upload` |
| Customer ticket | `/ticket/PQ-481920` |
| Staff sign-in | `/staff/login` |
| Staff dashboard | `/staff/dashboard` |

For the shop, run a production build:

```bash
bun run build
bun run start
```

### New shop computer

For a shop owner on a fresh Windows 10 or 11 PC. Open PowerShell, paste this line and answer the questions:

```powershell
iwr -useb https://raw.githubusercontent.com/fersonull/libreprint/main/scripts/install.ps1 | iex
```

It installs what is missing (Git, Node.js, Bun, zrok), downloads the app to `%USERPROFILE%\libreprint`, asks for the shop name, staff password, a free [zrok](https://myzrok.io) account token and a link name, adds a desktop icon, and starts the shop. Running it again is safe.

The desktop icon opens a numbered menu. The same actions work as commands in any terminal:

| Command | What it does |
|---|---|
| `libreprint start` / `stop` / `restart` | open or close the shop (`lbp` is short for `libreprint`) |
| `libreprint status` | is it running, can customers reach it, and is it listed |
| `libreprint doctor` | check everything and say how to fix each problem |
| `libreprint logs` | recent server and link messages |
| `libreprint update` | download the newest version from `main` |
| `libreprint password` / `link` | change the staff password or public link name |
| `libreprint shop` | ask for the shop to be listed on the customer site |
| `libreprint remove` | ask for the shop to be taken off the customer site; nothing is uninstalled |
| `libreprint autostart on` / `off` | start when signing in to Windows |
| `libreprint uninstall` | remove the command and shortcuts, keeping documents |

Setup offers to send a request to be listed, and `libreprint shop` sends it again. A new shop appears on the customer site once the site manager approves it at `/admin`.

### Daily start (shop PC)

One command starts the production server and the public zrok link, rebuilding first only if the code changed. Running it again is harmless: anything already running is left alone. Paste it into PowerShell:

```powershell
iwr -useb https://raw.githubusercontent.com/fersonull/libreprint/main/scripts/start.ps1 | iex
```

It opens the staff dashboard and prints the staff, shop Wi-Fi and customer addresses. The server and link run in the background with no window; to stop them, run `powershell -ExecutionPolicy Bypass -File scripts\libreprint.ps1 stop`. Settings: `LIBREPRINT_DIR` (project folder, default `C:\Dev\printqueue`), `LIBREPRINT_ZROK_NAME` (reserved zrok name, default `libreprint`), `LIBREPRINT_ZROK` (path to the zrok executable).

### Customer site (optional)

`web/` is a static site customers can open without being on the shop's Wi-Fi. It talks to each shop's app straight from the browser; files are still saved only on the shop computer.

1. Put your first shop in `web/shops.ts`, using its zrok address.
2. Deploy the repository to Vercel; `vercel.json` already builds only the site. Or run `bun scripts/build-site.ts` and host `web/out` anywhere (without the shop manager).
3. To manage shops at `/admin`: in the Vercel project, create a **private** Blob store and connect it, add an `ADMIN_PASSWORD` environment variable of at least 16 random characters, and redeploy. Whoever has that password decides where customers' documents are sent.
4. On each shop computer set `SITE_ORIGIN` in `.env.local` to the site's address, such as `https://your-site.vercel.app`, then run the start script again.

See [the design](docs/multi-shop-design.md).

### Configuration

Set these in `.env.local` before using it in a shop.

| Variable | What it does | Default |
|---|---|---|
| `STAFF_PASSWORD` | Password for the staff sign-in. **Required in production**: staff sign-in stays off until it is set. | `admin` in development only |
| `SITE_ORIGIN` | Address of the customer site allowed to call this shop. Read at build time. | unset: only this app's own pages |
| `STAFF_SESSION_SECRET` | Signs staff session cookies. Optional. | a random secret generated once into `data/.session-secret` |

Staff sign-in allows 10 attempts per 15 minutes per visitor, looking up tickets by code allows 20 per 10 minutes, and uploading allows 20 per 10 minutes. All limits live in memory and reset when the server restarts.

### Notifications

On their ticket page customers can tap **Notify me** to get a phone notification when their prints start and when they're ready for pickup, even with the page closed. This uses standard Web Push, which is free but needs:

- the site opened over **https** (the tunnel address, or `localhost`) and internet access, since notifications travel through Google's, Apple's or Microsoft's push service;
- on iPhone, the site added to the Home Screen first (iOS 16.4+); the page explains this.

On plain `http://` LAN addresses the button is replaced by a hint, and an open ticket page still beeps, vibrates and marks the tab title when the ticket changes.

Keys are generated once into `data/.vapid.json`. To manage them yourself, set `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (generate with `bunx web-push generate-vapid-keys`). Set `VAPID_SUBJECT` to a contact for the shop, e.g. `mailto:owner@yourshop.ph`; Apple's push service rejects some placeholder contacts.

### Languages

All text lives in `shared/i18n/locales/` as one JSON file per language, with English (`en.json`) as the source. Other languages are generated from it by a translation model that runs on this computer:

```bash
bun run translate          # every language in shared/i18n/languages.json
bun run translate fil      # just Filipino
```

The first run downloads Meta's NLLB model (about 600 MB) into `.cache/models/`; after that it works offline. Hand-written strings in `shared/i18n/overrides/<code>.json` always win over the machine translation, so fix a clumsy translation there and rerun. To add a language, add it to `languages.json` with its [NLLB code](https://github.com/facebookresearch/flores/blob/main/flores200/README.md#languages-in-flores-200) (e.g. Cebuano is `ceb_Latn`), run `bun run translate <code>`, then import the new file in `shared/i18n/messages.ts`.

Uploads and the database live in `data/` (`data/uploads/` and `data/printqueue.db`), which git ignores. Back up that folder to keep the shop's history.

## Project structure

The code is organised by feature: everything a feature needs lives in one folder, and features don't import each other.

```
web/                 The static customer site; reuses features/ and shared/
app/                 Routing only. Pages compose features; API route files just map a URL to a handler.
features/
  auth/              Staff sign-in form and sign-in API
  staff/             Overview, print desk, ticket workspace, transactions, staff APIs
  ticket/            Customer ticket page, live status, saved ticket image, ticket APIs
  upload/            Upload form, print settings, sheet preview, upload API
    index.ts         Public API, safe for the browser
    server.ts        Public server-only API (queries, route handlers)
shared/
  components/        UI used by several features, including shadcn/ui in components/ui
  i18n/              Language list, translation files (locales/) and hand-written overrides
  lib/               i18n provider, theme, utilities
  server/            Database, file storage, live updates, staff session, ticket lookup
proxy.ts             Guards staff pages, staff APIs and uploaded files
```

Rules:
- `app/` imports a feature only through its `index.ts` or `server.ts`.
- A feature never imports another feature. When a page needs two, the route composes them.
- `shared/` never imports from `features/`.
- New shadcn components go to `shared/components/ui` (see `components.json`).

## Checks

```bash
bun run typecheck
bun run lint
bun run shared/lib/ticket-progress.check.ts
bun run shared/server/rate-limit.check.ts
bun run features/ticket/recent-tickets.check.ts
bun run shared/i18n/messages.check.ts
bun --conditions=react-server run features/staff/queries.check.ts
```

The `.check.ts` files are small self-checks that sit next to the code they test.

## Built with

Next.js 16 (App Router), React 19, Tailwind CSS 4, shadcn/ui on Radix, Zustand, Recharts, lucide icons and SQLite.

## License

Copyright 2026 fersonull.

Licensed under the [Apache License, Version 2.0](LICENSE). You may use, modify and distribute this project under its terms; it is provided "as is", without warranties.
