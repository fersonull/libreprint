"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { SegmentedToggle } from "@/shared/components/segmented-toggle";
import { Button } from "@/shared/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/components/ui/alert-dialog";
import { formatFileSize } from "@/shared/lib/utils";
import { plural } from "../format";

type Found = { orders: number; bytes: number };

/** Deletes finished and cancelled orders with their documents, to free space and drop customers' files. */
export function CleanupDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState<"30" | "7" | "0">("30");
  const [found, setFound] = useState<(Found & { days: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // A count for another age must not sit under the button while the new one loads.
  const current = found?.days === days ? found : null;

  useEffect(() => {
    if (!open) return;
    let alive = true;
    fetch(`/api/staff/cleanup?days=${days}`)
      .then((res) => (res.ok ? (res.json() as Promise<Found>) : Promise.reject(res.status)))
      .then((body) => alive && setFound({ ...body, days }))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [open, days]);

  const clean = async () => {
    setBusy(true);
    setFailed(false);
    const res = await fetch(`/api/staff/cleanup?days=${days}`, { method: "DELETE" }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return setFailed(true);
    setOpen(false);
    router.refresh();
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setFound(null);
        setFailed(false);
      }}
    >
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="h-11">
          <Trash2 data-icon="inline-start" aria-hidden="true" />
          Clean up
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete old orders</AlertDialogTitle>
          <AlertDialogDescription>
            Removes finished and cancelled orders and their documents for good. Orders still waiting or printing are kept. Counts stay in Transactions, without names.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <SegmentedToggle
          label="Age"
          value={days}
          onChange={setDays}
          options={[
            { value: "30", label: "Over 30 days" },
            { value: "7", label: "Over 7 days" },
            { value: "0", label: "All finished" },
          ]}
        />
        <p className="text-sm" role="status">
          {failed
            ? "That didn't work. Check the connection and try again."
            : current
              ? current.orders
                ? `${plural(current.orders, "order")}, ${formatFileSize(current.bytes)} of documents.`
                : "Nothing to delete."
              : "Counting…"}
        </p>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep them</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={busy || !current?.orders}
            onClick={(event) => {
              event.preventDefault();
              void clean();
            }}
          >
            {busy ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
