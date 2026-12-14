"use client";

// The shop manager at /admin: sign-in, the unsaved draft of the shop list, and the dashboard around the pages.
// The server checks every request; nothing here is trusted.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowLeft, ChevronRight, ExternalLink, Inbox, LayoutDashboard, ListOrdered, RefreshCw, Settings, Store } from "lucide-react";
import { SIDEBAR_COOKIE } from "@/features/staff/shell/sidebar-cookie";
import { SidebarStoreProvider } from "@/features/staff/shell/sidebar-store";
import { DashboardShell } from "@/features/staff/shell/dashboard-shell";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
import { ThemeToggle } from "@/shared/components/controls";
import { LibrePrintLogo } from "@/shared/components/logo";
import { toast, Toaster } from "@/shared/components/toast";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { isShopList, newShopId, readShopList, type ShopEntry, type ShopRequest } from "../shop-list";
import { useWhileVisible } from "../shop";
import { SHOPS } from "../shops";
import { api, ApiError, UNREACHABLE, useLive, type Live } from "./data";
import { adminShopHref, SHOP_PANEL } from "./shared";
import { ShopSwitcher } from "./shop-switcher";

/** `key` is stable while editing; a new shop has no id until it is saved. */
export type Row = ShopEntry & { key: string };
type Draft = { version: string | null; published: ShopEntry[]; rows: Row[]; deleted: string[] };

const toRows = (shops: ShopEntry[]): Row[] => shops.map((s) => ({ ...s, key: s.id }));
const fingerprint = (rows: ShopEntry[]) => JSON.stringify(rows.map((r) => [r.id, r.name, r.area, r.url, !!r.hidden]));
const draftOf = (published: ShopEntry[], version: string | null): Draft => ({ published, version, rows: toRows(published), deleted: [] });

/** Past any cached copy, so what is edited is what was last saved. */
async function loadDraft() {
  const data = await api(`/api/shops?fresh=${Date.now()}`);
  if (!isShopList(data.shops)) throw new Error(UNREACHABLE);
  return draftOf(data.shops, data.version);
}

type Admin = {
  rows: Row[];
  published: ShopEntry[];
  live: Record<string, Live>;
  updatedAt: number | null;
  busy: boolean;
  patch: (key: string, change: Partial<Row>) => void;
  move: (key: string, by: number) => void;
  add: (shop?: Partial<Row>) => void;
  drop: (key: string) => void;
  askDelete: (row: Row) => void;
  /** Requests not already dealt with in the draft. */
  requests: ShopRequest[];
  requestError: string;
  /** False if the server did not take it; the reason has then been shown. */
  dismiss: (url: string) => Promise<boolean>;
};

const Context = createContext<Admin | null>(null);
export function useAdmin() {
  const admin = useContext(Context);
  if (!admin) throw new Error("useAdmin must be used inside AdminApp");
  return admin;
}

const PAGES: Record<string, string> = { "/admin": "Overview", "/admin/shops": "Shops", "/admin/requests": "Requests", [SHOP_PANEL]: "Overview", [`${SHOP_PANEL}/queue`]: "Queue", [`${SHOP_PANEL}/settings`]: "Settings" };
const message = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong.");
const requestKey = (r: ShopRequest) => `${r.remove ? "-" : "+"}${r.url}`;

function SignIn({ onSignedIn, problem }: { onSignedIn: () => Promise<void>; problem: string }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/session", { method: "POST", password });
      await onSignedIn();
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto min-h-dvh w-full max-w-sm px-4 text-foreground sm:px-6">
      <header className="flex h-16 items-center justify-between">
        <LibrePrintLogo size={26} />
        <ThemeToggle />
      </header>
      <main className="pt-8">
        <h1 className="mb-6 text-[22px] font-[650] tracking-[-0.02em]">Shop manager</h1>
        <form onSubmit={signIn} className="flex flex-col gap-4">
          {/* Lets a password manager file this password under a name. */}
          <input type="text" name="username" autoComplete="username" defaultValue="admin" hidden readOnly />
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted-foreground">
            Admin password
            <Input type="password" className="font-normal text-foreground" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="Enter the admin password" required />
          </label>
          {(error || problem) && <p role="alert" className="text-sm text-destructive">{error || problem}</p>}
          <Button type="submit" size="lg" disabled={busy || !password}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
          <p className="text-[13px] text-muted-foreground">You stay signed in on this device for 7 days, or until you sign out.</p>
        </form>
      </main>
    </div>
  );
}

export function AdminApp({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const shopId = useSearchParams().get("id") ?? "";
  /** undefined while finding out whether this device is signed in; null if it is not. */
  const [draft, setDraft] = useState<Draft | null>();
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [requests, setRequests] = useState<ShopRequest[]>([]);
  const [requestError, setRequestError] = useState("");
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [leaving, setLeaving] = useState(false);
  /** The requests already seen, so only a new one is announced; null before the first answer. */
  const known = useRef<Set<string> | null>(null);

  const signedIn = !!draft;
  const dirty = !!draft && (draft.deleted.length > 0 || fingerprint(draft.rows) !== fingerprint(draft.published));

  const enter = useCallback(async () => {
    const loaded = await loadDraft();
    setProblem("");
    setDraft(loaded);
    if (loaded.published.length && loaded.published.every((s) => s.hidden)) toast("Customers see no shops: every shop is hidden.", "warning");
  }, []);

  /** A call the server refused because the sign-in ran out sends us back to the sign-in screen. */
  const failed = useCallback((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) setDraft(null);
    toast(message(error), "error");
  }, []);

  useEffect(() => {
    api("/api/session")
      .then((data) => (data.signedIn ? enter() : setDraft(null)))
      .catch((error) => {
        setProblem(message(error));
        setDraft(null);
      });
  }, [enter]);

  const { live, updatedAt, refresh } = useLive(draft?.published ?? [], (shop, online) => {
    // Customers don't see a hidden shop, so it is not worth interrupting for.
    if (!shop.hidden) toast(online ? `${shop.name} is back online.` : `${shop.name} went offline.`, online ? "success" : "warning");
  });

  const askRequests = useCallback(
    (method = "GET", query = "") =>
      api(`/api/requests${query}`, { method })
        .then((data) => {
          if (!Array.isArray(data.requests)) throw new Error(UNREACHABLE);
          const list = data.requests as ShopRequest[];
          const before = known.current;
          if (before) list.filter((r) => !before.has(requestKey(r))).forEach((r) => toast(r.remove ? `${r.name} asks to be removed.` : `${r.name} asks to be listed.`));
          known.current = new Set(list.map(requestKey));
          setRequests(list);
          setRequestError("");
          return true;
        })
        .catch((error) => {
          setRequestError(message(error));
          if (method !== "GET") failed(error);
          else if (error instanceof ApiError && error.status === 401) setDraft(null);
          return false;
        }),
    [failed]
  );
  // Again after a save, which answers the requests it published.
  const version = draft?.version;
  useEffect(() => {
    if (signedIn) void askRequests();
  }, [signedIn, version, askRequests]);
  const poll = useCallback(() => {
    if (signedIn) void askRequests();
  }, [signedIn, askRequests]);
  useWhileVisible(poll, 30_000);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  const signOut = async () => {
    setLeaving(false);
    try {
      await api("/api/session", { method: "DELETE" });
      known.current = null;
      setRequests([]);
      setDraft(null);
      toast("Signed out.", "success");
    } catch (error) {
      toast(message(error), "error");
    }
  };

  const change = (next: (d: Draft) => Draft) => setDraft((d) => d && next(d));

  const save = async () => {
    if (!draft) return;
    const taken = draft.rows.map((r) => r.id).filter(Boolean);
    const shops = draft.rows.map(({ key, ...shop }) => {
      void key;
      if (shop.id) return shop;
      const id = newShopId(shop.name, shop.area, taken);
      taken.push(id);
      return { ...shop, id };
    });
    // The same rules the server applies, so a typing mistake is named without a round trip.
    const checked = readShopList(shops);
    if (typeof checked === "string") return toast(checked, "error");
    setBusy(true);
    try {
      const data = await api("/api/shops", { method: "PUT", body: { shops: checked, version: draft.version, deleted: draft.deleted } });
      if (!isShopList(data.shops)) throw new Error(UNREACHABLE);
      setDraft(draftOf(data.shops, data.version));
      toast("Saved. Customers see the change within a minute.", "success");
    } catch (error) {
      failed(error);
    }
    setBusy(false);
  };

  const remove = (row: Row) => {
    setDeleting(null);
    change((d) => ({ ...d, rows: d.rows.filter((r) => r.key !== row.key), deleted: [...d.deleted, row.id] }));
    toast(`${row.name} is removed here. Save to delete it for good.`, "warning");
    // The backup list is part of the site's code, which this page cannot change.
    if (SHOPS.some((s) => s.id === row.id)) toast(`${row.name} is also in the site's backup list, web/shops.ts. Remove it there too.`, "warning");
  };

  if (draft === undefined) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 pt-20" role="status" aria-label="Loading">
        <Skeleton className="h-24" />
        <Skeleton className="mt-3 h-72" />
      </div>
    );
  }
  if (!draft) {
    return (
      <>
        <SignIn onSignedIn={enter} problem={problem} />
        <Toaster />
      </>
    );
  }

  // One already added to or deleted from the draft is dealt with.
  const waiting = requests.filter((r) => draft.rows.some((row) => row.url === r.url) === !!r.remove);
  const admin: Admin = {
    rows: draft.rows,
    published: draft.published,
    live,
    updatedAt,
    busy,
    patch: (key, patch) => change((d) => ({ ...d, rows: d.rows.map((r) => (r.key === key ? { ...r, ...patch } : r)) })),
    move: (key, by) =>
      change((d) => {
        const rows = [...d.rows];
        const i = rows.findIndex((r) => r.key === key);
        if (i < 0 || !rows[i + by]) return d;
        [rows[i], rows[i + by]] = [rows[i + by], rows[i]];
        return { ...d, rows };
      }),
    add: (shop) => change((d) => ({ ...d, rows: [...d.rows, { key: crypto.randomUUID(), name: "", area: "", url: "", ...shop, id: "" }] })),
    drop: (key) => change((d) => ({ ...d, rows: d.rows.filter((r) => r.key !== key) })),
    askDelete: setDeleting,
    requests: waiting,
    requestError,
    dismiss: (url) => askRequests("DELETE", `?url=${encodeURIComponent(url)}`),
  };

  // One shop has its own panel: the same sign-in and unsaved draft, with links about that shop only.
  const inShop = pathname.startsWith(SHOP_PANEL);
  const shop = inShop ? draft.published.find((s) => s.id === shopId) : undefined;
  const nav = inShop
    ? [
        { title: "All shops", href: "/admin/shops", icon: ArrowLeft, exact: true },
        ...(shop
          ? [
              { title: "Overview", href: adminShopHref(shop.id), icon: LayoutDashboard, exact: true, badge: waiting.filter((r) => r.url === shop.url).length },
              { title: "Queue", href: adminShopHref(shop.id, "queue"), icon: ListOrdered },
              { title: "Settings", href: adminShopHref(shop.id, "settings"), icon: Settings },
            ]
          : []),
      ]
    : [
        { title: "Overview", href: "/admin", icon: LayoutDashboard, exact: true },
        { title: "Shops", href: "/admin/shops", icon: Store },
        { title: "Requests", href: "/admin/requests", icon: Inbox, badge: waiting.length },
      ];

  const refreshAll = async () => {
    const [, asked] = await Promise.all([refresh(), askRequests()]);
    if (asked) toast("Up to date.", "success");
  };

  return (
    <Context.Provider value={admin}>
      <SidebarStoreProvider initialCollapsed={document.cookie.includes(`${SIDEBAR_COOKIE}=1`)}>
        <DashboardShell
          nav={nav}
          navLabel={shop ? shop.name : "Shop manager"}
          brand={inShop ? <ShopSwitcher shops={draft.published} current={shop?.id ?? ""} /> : undefined}
          home="/admin"
          crumb={
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="hidden text-muted-foreground sm:inline">Admin</span>
              <ChevronRight className="hidden size-3.5 text-muted-foreground sm:block" aria-hidden="true" />
              {shop && (
                <>
                  <span className="hidden truncate text-muted-foreground sm:inline">{shop.name}</span>
                  <ChevronRight className="hidden size-3.5 text-muted-foreground sm:block" aria-hidden="true" />
                </>
              )}
              <span className="truncate font-medium" aria-current="page">{PAGES[pathname] ?? "Overview"}</span>
            </nav>
          }
          actions={
            <>
              <Button variant="ghost" size="sm" className="h-10 min-w-10" onClick={refreshAll}>
                <RefreshCw data-icon="inline-start" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Refresh</span>
              </Button>
              <Button asChild variant="ghost" size="sm" className="h-10 min-w-10">
                <Link href="/" target="_blank">
                  <ExternalLink data-icon="inline-start" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">View site</span>
                </Link>
              </Button>
            </>
          }
          toggles={<ThemeToggle />}
          signOutLabel="Sign out"
          onSignOut={() => (dirty ? setLeaving(true) : void signOut())}
        >
          {children}
          {dirty && (
            <div className="sticky bottom-3 z-20 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 shadow-lg">
              <p className="text-sm font-medium">Unsaved changes</p>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" disabled={busy} onClick={() => { setDraft(draftOf(draft.published, draft.version)); toast("Changes discarded."); }}>
                  Discard
                </Button>
                <Button type="button" disabled={busy} onClick={save}>
                  {busy ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </div>
          )}
        </DashboardShell>
      </SidebarStoreProvider>
      <ConfirmDialog
        isOpen={deleting !== null}
        title={`Delete ${deleting?.name ?? "this shop"}?`}
        message="Once saved this can't be undone: customers' old tickets and installed apps for this shop will only show the shop list."
        confirmLabel="Delete shop"
        cancelLabel="Keep it"
        onConfirm={() => deleting && remove(deleting)}
        onCancel={() => setDeleting(null)}
      />
      <ConfirmDialog
        isOpen={leaving}
        title="Sign out?"
        message="Your unsaved changes will be lost."
        confirmLabel="Sign out"
        cancelLabel="Stay"
        onConfirm={signOut}
        onCancel={() => setLeaving(false)}
      />
      <Toaster />
    </Context.Provider>
  );
}
