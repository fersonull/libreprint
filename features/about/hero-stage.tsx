"use client";

import { useState } from "react";
import { FileText } from "lucide-react";
import { PrinterScene, StatusPlates, type PlateStage } from "@/shared/components/illustrations";
import { SegmentedToggle } from "@/shared/components/segmented-toggle";
import { useI18n } from "@/shared/lib/i18n";

const STAGE_NOTES: Record<PlateStage, "about_stage_note_queued" | "about_stage_note_printing" | "about_stage_note_done"> = {
  queued: "about_stage_note_queued",
  printing: "about_stage_note_printing",
  done: "about_stage_note_done",
};

const STAGE_BADGES: Record<PlateStage, "stage_queued" | "stage_printing" | "stage_done"> = {
  queued: "stage_queued",
  printing: "stage_printing",
  done: "stage_done",
};

/**
 * Interactive claim-ticket & printer-stage preview so visitors can click
 * through Queued -> Printing -> Ready and see how the live ticket behaves.
 */
export function HeroStage() {
  const { t } = useI18n();
  const [stage, setStage] = useState<PlateStage>("printing");

  const stageLabels: Record<PlateStage, string> = {
    queued: t("stage_queued"),
    printing: t("stage_printing"),
    done: t("stage_done"),
  };

  return (
    <section
      aria-label={t("about_stage_hint")}
      className="rounded-2xl bg-card p-5 sm:p-8 lg:p-10"
    >
      <div className="grid items-center gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:gap-10">
        {/* Paper claim stub preview */}
        <div className="rounded-xl bg-background p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">{t("about_preview_code_label")}</p>
              <p className="mt-1 text-3xl font-[650] tracking-[-0.03em] text-foreground">
                <span className="marker">PQ-481920</span>
              </p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-field px-3 py-1 text-xs font-semibold text-foreground">
              <span
                aria-hidden="true"
                className={
                  stage === "printing"
                    ? "size-2 rounded-full bg-paint animate-pulse-subtle"
                    : stage === "done"
                      ? "size-2 rounded-full bg-foreground"
                      : "size-2 rounded-full border-2 border-muted-foreground"
                }
              />
              {t(STAGE_BADGES[stage])}
            </span>
          </div>

          <div className="my-4 border-t border-dashed border-border" aria-hidden="true" />

          <div className="flex items-center gap-3 rounded-lg bg-field px-3.5 py-2.5">
            <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{t("about_stage_sample_file")}</p>
              <p className="text-xs text-muted-foreground">{t("about_stage_sample_meta")}</p>
            </div>
          </div>

          <p
            key={stage}
            aria-live="polite"
            className="howto-in mt-4 min-h-10 text-sm leading-relaxed text-pretty text-muted-foreground"
          >
            {t(STAGE_NOTES[stage])}
          </p>
        </div>

        {/* Interactive stage switcher + printer illustration */}
        <div className="flex flex-col gap-5">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
            <PrinterScene active={stage === "printing"} className="w-40 shrink-0 sm:w-44" />
            <div className="w-full flex-1">
              <StatusPlates stage={stage} labels={stageLabels} />
            </div>
          </div>

          <div className="pt-1">
            <SegmentedToggle
              label={t("about_stage_hint")}
              value={stage}
              onChange={setStage}
              options={[
                { value: "queued", label: stageLabels.queued },
                { value: "printing", label: stageLabels.printing },
                { value: "done", label: stageLabels.done },
              ]}
            />
            <p className="mt-2.5 text-center text-xs text-muted-foreground sm:text-left">
              {t("about_stage_hint")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
