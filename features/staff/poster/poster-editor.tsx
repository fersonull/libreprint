"use client";

import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { Download, RotateCcw } from "lucide-react";
import { toPng } from "html-to-image";
import { deliverImage } from "@/features/ticket/save-image/deliver-image";
import { toast, Toaster } from "@/shared/components/toast";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Spinner } from "@/shared/components/ui/spinner";
import { SegmentedToggle } from "@/shared/components/segmented-toggle";
import { sameHost, type PosterInfo } from "./info";
import { POSTER, PosterTemplate, type Only } from "./poster-template";

const KEY = "libreprint:poster";
const CHANGED = "libreprint:poster-changed";

// Only what staff typed is kept, so the rest follows the shop: a new network address shows up by itself.
function subscribe(changed: () => void) {
  addEventListener(CHANGED, changed);
  addEventListener("storage", changed);
  return () => {
    removeEventListener(CHANGED, changed);
    removeEventListener("storage", changed);
  };
}
// Kept here too, for a browser that blocks storage.
let memory: string | null = null;
function read() {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}
function write(edits: Partial<PosterInfo> | null) {
  memory = edits && JSON.stringify(edits);
  try {
    if (memory) localStorage.setItem(KEY, memory);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the edits last until the page is closed.
  }
  dispatchEvent(new Event(CHANGED));
}
function parse(text: string | null): Partial<PosterInfo> {
  try {
    return JSON.parse(text ?? "{}") ?? {};
  } catch {
    return {};
  }
}

type Kind = "full" | Only;
const KINDS: { value: Kind; label: string }[] = [
  { value: "full", label: "Full poster" },
  { value: "lan", label: "Walk-in QR" },
  { value: "online", label: "Online QR" },
];
const FILE: Record<Kind, string> = { full: "poster", lan: "walk-in-qr", online: "online-qr" };

/** `only` marks a field that one of the single codes does not show. */
const FIELDS: { key: keyof PosterInfo; label: string; max: number; hint?: string; only?: Only }[] = [
  { key: "shopName", label: "Shop name", max: 40 },
  { key: "wifiName", only: "lan", label: "Wi-Fi name", max: 32, hint: "Left empty, the poster has a line to write on." },
  { key: "wifiPassword", only: "lan", label: "Wi-Fi password", max: 63, hint: "Anyone who sees the poster can read it." },
  { key: "lanUrl", only: "lan", label: "Link on the shop's Wi-Fi", max: 120, hint: "Works on the same Wi-Fi only. Empty to leave this way off." },
  { key: "onlineUrl", only: "online", label: "Link from the internet", max: 120, hint: "Empty to leave this way off." },
];

export function PosterEditor({ defaults }: { defaults: PosterInfo }) {
  const edits = parse(useSyncExternalStore(subscribe, read, () => null));
  const info = { ...defaults, ...edits };
  const posterRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const [kind, setKind] = useState<Kind>("full");
  const only = kind === "full" ? undefined : kind;
  // A single code with no link would be an empty page.
  const empty = !!only && !info[only === "lan" ? "lanUrl" : "onlineUrl"].trim();
  const [scale, setScale] = useState(0);
  // The router can give this PC a new address, which makes a printed one useless.
  const staleLan = !!defaults.lanUrl && !!info.lanUrl.trim() && !sameHost(info.lanUrl, defaults.lanUrl);

  // The poster is drawn at full size and shrunk to fit; the download takes it at full size.
  const fit = useCallback((frame: HTMLDivElement | null) => {
    if (!frame) return;
    const observer = new ResizeObserver(() => setScale(frame.clientWidth / POSTER.width));
    observer.observe(frame);
    return () => observer.disconnect();
  }, [setScale]);

  const download = async () => {
    setSaving(true);
    try {
      await document.fonts.ready;
      // 3.125 × 96 dpi = 300 dpi.
      const image = await toPng(posterRef.current!, { ...POSTER, pixelRatio: 3.125 });
      await deliverImage(image, `libreprint-${FILE[kind]}.png`, `${info.shopName} poster`);
    } catch (error) {
      console.error("Failed to save the poster:", error);
      toast("Couldn't make the image. Try again.", "error");
    }
    setSaving(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[22px] font-[650] tracking-[-0.02em]">Poster</h1>
          <p className="text-sm text-muted-foreground">Print it on A4 and put it on the wall.</p>
        </div>
        <Button type="button" onClick={download} disabled={saving || empty}>
          {saving ? <Spinner data-icon="inline-start" /> : <Download data-icon="inline-start" aria-hidden="true" />}
          Download
        </Button>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
            <CardDescription>Changes are remembered on this device.</CardDescription>
          </CardHeader>
          <CardContent>
            <SegmentedToggle label="What to print" value={kind} onChange={setKind} options={KINDS} />
            {empty && <p role="alert" className="text-xs text-destructive">Add the link below to make this code.</p>}
            {FIELDS.filter((field) => !only || !field.only || field.only === only).map(({ key, label, max, hint }) => (
              <label key={key} className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted-foreground">
                {label}
                <Input className="font-normal text-foreground" value={info[key]} maxLength={max} autoComplete="off" onChange={(e) => write({ ...edits, [key]: e.target.value })} />
                {hint && <span className="text-xs font-normal">{hint}</span>}
                {key === "lanUrl" && staleLan && (
                  <span role="alert" className="text-xs font-normal text-destructive">
                    This PC is at {defaults.lanUrl.replace(/^https?:\/\//, "").split("/")[0]} now, so this link won&apos;t open on other devices.{" "}
                    <button type="button" className="font-semibold underline underline-offset-2" onClick={() => write({ ...edits, lanUrl: undefined })}>
                      Use it
                    </button>
                  </span>
                )}
              </label>
            ))}
            <Button type="button" variant="ghost" size="sm" className="self-start" disabled={Object.keys(edits).length === 0} onClick={() => write(null)}>
              <RotateCcw data-icon="inline-start" aria-hidden="true" />
              Reset to the shop&apos;s details
            </Button>
          </CardContent>
        </Card>

        <div className="w-full max-w-xl justify-self-center">
          <div ref={fit} className="overflow-hidden rounded-lg border" style={{ height: POSTER.height * scale }}>
            <div className="origin-top-left" style={{ width: POSTER.width, transform: `scale(${scale})` }}>
              <PosterTemplate ref={posterRef} info={info} only={only} />
            </div>
          </div>
        </div>
      </div>
      <Toaster />
    </div>
  );
}
