"use client";

import Link from "next/link";
import { UploadCloud } from "lucide-react";
import { EmptyState } from "@/shared/components/empty-state";
import { EmptyTray } from "@/shared/components/illustrations";
import { Button } from "@/shared/components/ui/button";
import { useShop } from "@/shared/lib/shop";
import { StatusBadge, type PrintStatus } from "@/shared/components/status-badge";
import { LiveRefresh } from "@/shared/components/live-refresh";
import { Pager } from "@/shared/components/pager";
import { useI18n } from "@/shared/lib/i18n";

/** One masked ticket on the public board. */
export type PublicQueueEntry = { code: string; status: PrintStatus };

type Paging = { total: number; page: number; pageCount: number; pageSize: number };

export function QueueBoard({ waiting, ready, paging, onRefresh }: { waiting: PublicQueueEntry[]; ready: PublicQueueEntry[]; paging: Paging; onRefresh?: () => void }) {
  const offset = (paging.page - 1) * paging.pageSize;
  const { t } = useI18n();
  const shop = useShop();
  const empty = ready.length === 0 && paging.total === 0;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex items-center justify-between gap-3">
          <h1 className="text-[22px] font-[650] tracking-[-0.02em] text-foreground">{t("queue_title")}</h1>
          <LiveRefresh onTick={onRefresh} />
      </header>

      {empty ? (
        <EmptyState art={EmptyTray} title={t("queue_empty_title")} hint={t("queue_empty_hint")} className="rounded-xl bg-card py-14">
          <Button asChild className="h-11">
            <Link href={shop.uploadHref}>
              <UploadCloud data-icon="inline-start" aria-hidden="true" />
              {t("upload_nav")}
            </Link>
          </Button>
        </EmptyState>
      ) : (
        <>
          <section aria-labelledby="ready-heading">
            <h2 id="ready-heading" className="mb-3 text-sm font-semibold text-foreground">
              {t("stage_done")} <span className="font-normal text-muted-foreground">· {ready.length}</span>
            </h2>
            {ready.length === 0 ? (
              <EmptyState title={t("queue_none_ready")} hint={t("queue_ready_hint")} className="rounded-xl bg-card py-6" />
            ) : (
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ready.map((e, i) => (
                  <li
                    key={i}
                    className="rounded-xl bg-paint px-4 py-3 text-center text-xl font-semibold tracking-wide text-black"
                  >
                    {e.code}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="waiting-heading">
            <h2 id="waiting-heading" className="mb-3 text-sm font-semibold text-foreground">
              {t("queue_in_line")} <span className="font-normal text-muted-foreground">· {paging.total}</span>
            </h2>
            {waiting.length === 0 ? (
              <EmptyState title={t("queue_none_waiting")} hint={t("queue_waiting_hint")} className="rounded-xl bg-card py-6" />
            ) : (
              <ol className="divide-y rounded-xl bg-card">
                {waiting.map((e, i) => (
                  <li key={i} className="flex items-center gap-4 px-4 py-3">
                    <span className="w-6 text-right text-sm tabular-nums text-muted-foreground">{offset + i + 1}</span>
                    <span className="flex-1 font-mono text-lg font-semibold tracking-wide text-foreground">{e.code}</span>
                    <StatusBadge status={e.status} label={t(`status_${e.status}`)} />
                  </li>
                ))}
              </ol>
            )}
            {paging.pageCount > 1 && (
              <div className="mt-3">
                <Pager {...paging} />
              </div>
            )}
          </section>

          <p className="text-xs text-muted-foreground">{t("queue_masked_note")}</p>
        </>
      )}
    </div>
  );
}
