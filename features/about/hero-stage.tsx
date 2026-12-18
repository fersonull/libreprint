"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FileText, Monitor, Printer, Smartphone } from "lucide-react";
import { PrinterScene, StatusPlates, type PlateStage } from "@/shared/components/illustrations";
import { SegmentedToggle } from "@/shared/components/segmented-toggle";
import { useI18n } from "@/shared/lib/i18n";
import { EASE_OUT } from "./motion-primitives";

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

function LinkTrack({ active, done }: { active: boolean; done: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`relative h-0.5 flex-1 overflow-hidden rounded-full transition-colors duration-300 ${
        done ? "bg-paint" : "bg-border"
      }`}
    >
      {active && (
        <span className="animate-signal-travel absolute inset-y-0 left-0 w-1/3 rounded-full bg-paint" />
      )}
    </div>
  );
}

/**
 * Interactive claim-ticket & Starlink-inspired local link telemetry preview.
 * Lets visitors step through Queued -> Printing -> Ready and watch live status & link motion.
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
      {/* Starlink-style Master Status & Local Link Telemetry Strip */}
      <div className="mb-6 flex flex-col gap-3 rounded-xl bg-background px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="relative flex size-2.5 items-center justify-center" aria-hidden="true">
            {stage === "printing" && (
              <span className="animate-signal-pulse absolute inset-0 rounded-full bg-paint" />
            )}
            <span
              className={`relative size-2 rounded-full transition-colors duration-200 ${
                stage === "printing"
                  ? "bg-paint"
                  : stage === "done"
                    ? "bg-foreground"
                    : "border-2 border-muted-foreground bg-transparent"
              }`}
            />
          </span>
          <AnimatePresence mode="wait">
            <motion.span
              key={stage}
              initial={{ opacity: 0, y: 4, filter: "blur(2px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -4, filter: "blur(2px)" }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              className="text-xs font-semibold tracking-tight text-foreground"
            >
              {t(STAGE_BADGES[stage])}
            </motion.span>
          </AnimatePresence>
        </div>

        {/* 3-node link path: Phone -> Shop PC -> Printer */}
        <div className="flex flex-1 items-center gap-2 sm:max-w-md">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <Smartphone className="size-3.5 text-foreground" aria-hidden="true" />
            <span className="hidden xs:inline sm:inline">{t("about_link_phone")}</span>
          </span>
          <LinkTrack active={stage === "printing" || stage === "queued"} done={stage === "done"} />
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-field px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
            <Monitor className="size-3" aria-hidden="true" />
            <span>{t("about_link_pc")}</span>
          </span>
          <LinkTrack active={stage === "printing"} done={stage === "done"} />
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <Printer className="size-3.5 text-foreground" aria-hidden="true" />
            <span className="hidden xs:inline sm:inline">{t("about_link_printer")}</span>
          </span>
        </div>
      </div>

      <div className="grid items-center gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:gap-10">
        {/* Paper claim stub preview */}
        <motion.div
          layout
          transition={{ type: "spring", stiffness: 360, damping: 32 }}
          className="rounded-xl bg-background p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">{t("about_preview_code_label")}</p>
              <p className="mt-1 text-3xl font-[650] tracking-[-0.03em] text-foreground">
                <span className="marker">PQ-481920</span>
              </p>
            </div>
            <AnimatePresence mode="wait">
              <motion.span
                key={stage}
                initial={{ opacity: 0, scale: 0.96, filter: "blur(2px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.96, filter: "blur(2px)" }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
                className="inline-flex items-center gap-2 rounded-full bg-field px-3 py-1 text-xs font-semibold text-foreground"
              >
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
              </motion.span>
            </AnimatePresence>
          </div>

          <div className="my-4 border-t border-dashed border-border" aria-hidden="true" />

          <div className="flex items-center gap-3 rounded-lg bg-field px-3.5 py-2.5">
            <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{t("about_stage_sample_file")}</p>
              <p className="text-xs text-muted-foreground">{t("about_stage_sample_meta")}</p>
            </div>
          </div>

          <div className="mt-4 min-h-11" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.p
                key={stage}
                initial={{ opacity: 0, y: 6, filter: "blur(2px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, filter: "blur(2px)" }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
                className="text-sm leading-relaxed text-pretty text-muted-foreground"
              >
                {t(STAGE_NOTES[stage])}
              </motion.p>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Interactive stage switcher + printer illustration */}
        <div className="flex flex-col gap-5">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
            <motion.div
              animate={{ y: stage === "printing" ? -2 : stage === "done" ? 2 : 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
            >
              <PrinterScene active={stage === "printing"} className="w-40 shrink-0 sm:w-44" />
            </motion.div>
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
