"use client";

// The shop manager at /admin. The server checks the password on every request; nothing here is trusted.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
import { LibrePrintLogo } from "@/shared/components/logo";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { isShopList, newShopId, readShopList, type ShopEntry, type ShopRequest } from "./shop-list";
import { shopFor, useOnline, useWhileVisible } from "./shop";
import { SHOPS } from "./shops";

/** `key` is stable while editing; a new shop has no id until it is saved. */
type Row = ShopEntry & { key: string };
type Session = { password: string; version: string | null; saved: string; rows: Row[]; deleted: string[] };

const toRows = (shops: ShopEntry[]): Row[] => shops.map((s) => ({ ...s, key: s.id }));
const fingerprint = (rows: Row[]) => JSON.stringify(rows.map((r) => [r.id, r.name, r.area, r.url, !!r.hidden]));
const open = (password: string, shops: ShopEntry[], version: string | null): Session => {
  const rows = toRows(shops);
  return { password, version, rows, saved: fingerprint(rows), deleted: [] };
};

const UNREACHABLE = "Couldn't reach the server. Try again.";

async function api(path: string, password: string, method = "GET", body?: object) {
  const res = await fetch(path, {
    method,
    headers: { authorization: `Bearer ${encodeURIComponent(password)}`, ...(body && { "content-type": "application/json" }) },
    body: body && JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok || !data) throw new Error(data?.error ?? UNREACHABLE);
  return data;
}

async function call(password: string, body?: object) {
  const data = await api("/api/shops", password, body ? "PUT" : "GET", body);
  if (!isShopList(data.shops)) throw new Error(UNREACHABLE);
  return data as { shops: ShopEntry[]; version: string | null };
}

function Status({ shop }: { shop: ShopEntry }) {
  const { online } = useOnline(shopFor(shop), true);
  return (
    <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground" role="status">
      <span className={`size-2.5 rounded-full ${online ? "bg-paint" : "border-2 border-muted-foreground"}`} aria-hidden="true" />
      {online === null ? "Checking…" : online ? "Online" : "Offline"}
    </p>
  );
}

function Labelled({ label, ...input }: { label: string } & React.ComponentProps<typeof Input>) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted-foreground">
      {label}
      {/* Or the typed text takes the label's grey. */}
      <Input {...input} className="font-normal text-foreground" />
    </label>
  );
}

/** Shops asking to be listed or removed. Acting on one only changes the form; saving publishes it. */
function Requests({ password, saved, inForm, onAdd, onDelete }: { password: string; saved: string; inForm: string[]; onAdd: (request: ShopRequest) => void; onDelete: (url: string) => void }) {
  const [requests, setRequests] = useState<ShopRequest[]>([]);
  const [error, setError] = useState("");

  const ask = useCallback(
    (method = "GET", query = "") => {
      api(`/api/requests${query}`, password, method)
        .then((data) => {
          if (!Array.isArray(data.requests)) throw new Error(UNREACHABLE);
          setRequests(data.requests);
          setError("");
        })
        .catch((err: Error) => setError(err.message));
    },
    [password]
  );
  // Again after a save, which answers the requests it published.
  useEffect(() => ask(), [ask, saved]);
  useWhileVisible(ask, 30_000);

  // One already added to or deleted from the form is dealt with.
  const waiting = requests.filter((r) => inForm.includes(r.url) === !!r.remove);
  if (!error && waiting.length === 0) return null;
  const groups = [
    { title: "Waiting to be listed", list: waiting.filter((r) => !r.remove) },
    { title: "Asking to be removed", list: waiting.filter((r) => r.remove) },
  ].filter((group) => group.list.length > 0);

  return (
    <div className="mb-8 flex flex-col gap-6">
      {error && <p role="alert" className="text-sm text-destructive">Couldn&apos;t load requests. {error}</p>}
      {groups.map(({ title, list }) => (
    <section key={title} aria-label={title} className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">
        {title} <span className="font-normal text-muted-foreground">· {list.length}</span>
      </h2>
      {list.map((r) => (
        <div key={r.url} className="flex flex-wrap items-center gap-3 rounded-xl bg-card px-5 py-4">
          <div className="min-w-0 flex-1 basis-48">
            <p className="text-[15px] font-semibold break-words">{r.name}</p>
            {r.area && <p className="text-[13px] break-words text-muted-foreground">{r.area}</p>}
            <p className="text-[13px] break-all text-muted-foreground">{r.url}</p>
            <Status shop={{ ...r, id: "request" }} />
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" className="h-11" onClick={() => ask("DELETE", `?url=${encodeURIComponent(r.url)}`)}>
              {r.remove ? "Keep it" : "Dismiss"}
            </Button>
            {r.remove ? (
              <Button type="button" variant="destructive" className="h-11" onClick={() => onDelete(r.url)}>
                Delete
              </Button>
            ) : (
              <Button type="button" className="h-11" onClick={() => onAdd(r)}>
                Add
              </Button>
            )}
          </div>
        </div>
      ))}
    </section>
      ))}
    </div>
  );
}

export function Admin() {
  const [session, setSession] = useState<Session | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleting, setDeleting] = useState<Row | null>(null);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await task();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
    setBusy(false);
  };

  const signIn = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const data = await call(password);
      setSession(open(password, data.shops, data.version));
      setPassword("");
    });
  };

  const change = (rows: Row[]) => {
    setNotice("");
    setSession((s) => s && { ...s, rows });
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!session) return;
    void run(async () => {
      const taken = session.rows.map((r) => r.id).filter(Boolean);
      const shops = session.rows.map(({ key, ...shop }) => {
        void key;
        if (shop.id) return shop;
        const id = newShopId(shop.name, shop.area, taken);
        taken.push(id);
        return { ...shop, id };
      });
      // The same rules the server applies, so a typing mistake is named without a round trip.
      const checked = readShopList(shops);
      if (typeof checked === "string") throw new Error(checked);
      const data = await call(session.password, { shops: checked, version: session.version, deleted: session.deleted });
      setSession(open(session.password, data.shops, data.version));
      setNotice("Saved. Customers see the change within a minute.");
    });
  };

  const remove = (row: Row) => {
    setDeleting(null);
    setSession((s) => s && { ...s, rows: s.rows.filter((r) => r.key !== row.key), deleted: [...s.deleted, row.id] });
    // The backup list is part of the site's code, which this page cannot change.
    const backup = SHOPS.some((s) => s.id === row.id) ? " It is also in the site's backup list, web/shops.ts; remove it there too." : "";
    setNotice(`${row.name} is removed below. Save changes to delete it for good.${backup}`);
  };

  const message = (
    <>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
    </>
  );

  return (
    <div className="mx-auto min-h-dvh w-full max-w-2xl px-4 pb-12 text-foreground sm:px-6">
      <header className="flex h-16 items-center justify-between">
        <LibrePrintLogo size={26} />
        {session && (
          <Button variant="ghost" onClick={() => location.reload()}>
            Sign out
          </Button>
        )}
      </header>

      <main className="pt-8">
        <h1 className="mb-6 text-[22px] font-[650] tracking-[-0.02em]">Shop manager</h1>

        {!session ? (
          <form onSubmit={signIn} className="flex max-w-sm flex-col gap-4">
            {/* Lets a password manager file this password under a name. */}
            <input type="text" name="username" autoComplete="username" defaultValue="admin" hidden readOnly />
            <Labelled label="Admin password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="Enter the admin password" required />
            {message}
            <Button type="submit" size="lg" disabled={busy || !password}>
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        ) : (
          <>
            <Requests
              password={session.password}
              saved={session.saved}
              inForm={session.rows.map((row) => row.url)}
              onDelete={(url) => setDeleting(session.rows.find((row) => row.url === url) ?? null)}
              onAdd={(request) => {
                change([...session.rows, { ...request, key: request.url, id: "" }]);
                setNotice(`${request.name} is added below. Save changes to publish it.`);
              }}
            />
            <form onSubmit={save} className="flex flex-col gap-3">
              {session.rows.map((row, i) => {
                const set = (patch: Partial<Row>) => change(session.rows.map((r) => (r.key === row.key ? { ...r, ...patch } : r)));
                const move = (by: number) => {
                  const rows = [...session.rows];
                  [rows[i], rows[i + by]] = [rows[i + by], rows[i]];
                  change(rows);
                };
                const published = row.id && typeof readShopList([row]) !== "string";
                return (
                  <fieldset key={row.key} className="flex flex-col gap-3 rounded-xl bg-card px-5 py-4" disabled={busy}>
                    <legend className="sr-only">{row.name || "New shop"}</legend>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[15px] font-semibold break-words">
                          {row.name || "New shop"}
                          {row.hidden && <span className="font-normal text-muted-foreground"> · hidden</span>}
                        </p>
                        {published ? <Status shop={row} /> : <p className="text-[13px] text-muted-foreground">Not saved yet</p>}
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button type="button" variant="ghost" size="icon" className="size-10" aria-label="Move up" disabled={i === 0} onClick={() => move(-1)}>
                          <ArrowUp aria-hidden="true" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" className="size-10" aria-label="Move down" disabled={i === session.rows.length - 1} onClick={() => move(1)}>
                          <ArrowDown aria-hidden="true" />
                        </Button>
                        {row.id ? (
                          <Button type="button" variant="ghost" size="icon" className="size-10" aria-label={row.hidden ? "Show to customers" : "Hide from customers"} title={row.hidden ? "Show to customers" : "Hide from customers"} onClick={() => set({ hidden: !row.hidden })}>
                            {row.hidden ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                          </Button>
                        ) : null}
                        {row.id && row.hidden ? (
                          <Button type="button" variant="ghost" size="icon" className="size-10 text-destructive" aria-label="Delete shop" title="Delete shop" onClick={() => setDeleting(row)}>
                            <Trash2 aria-hidden="true" />
                          </Button>
                        ) : null}
                        {!row.id && (
                          <Button type="button" variant="ghost" size="icon" className="size-10" aria-label="Remove new shop" onClick={() => change(session.rows.filter((r) => r.key !== row.key))}>
                            <Trash2 aria-hidden="true" />
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Labelled label="Shop name" value={row.name} maxLength={60} required onChange={(e) => set({ name: e.target.value })} />
                      <Labelled label="Town or area" value={row.area} maxLength={60} onChange={(e) => set({ area: e.target.value })} />
                    </div>
                    <Labelled label="Address" type="url" value={row.url} required placeholder="https://name.shares.zrok.io" onChange={(e) => set({ url: e.target.value })} />
                  </fieldset>
                );
              })}

              <Button type="button" variant="outline" className="h-11 self-start" disabled={busy} onClick={() => change([...session.rows, { key: crypto.randomUUID(), id: "", name: "", area: "", url: "" }])}>
                <Plus data-icon="inline-start" aria-hidden="true" />
                Add shop
              </Button>
              {message}
              <Button type="submit" size="lg" disabled={busy || fingerprint(session.rows) === session.saved}>
                {busy ? "Saving…" : "Save changes"}
              </Button>
            </form>
            <ConfirmDialog
              isOpen={deleting !== null}
              title={`Delete ${deleting?.name ?? "this shop"}?`}
              message="Once saved this can't be undone: customers' old tickets and installed apps for this shop will only show the shop list."
              confirmLabel="Delete shop"
              cancelLabel="Keep it"
              onConfirm={() => deleting && remove(deleting)}
              onCancel={() => setDeleting(null)}
            />
          </>
        )}
      </main>
    </div>
  );
}
