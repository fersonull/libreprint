import { Plus } from "lucide-react";
import { PrinterScene } from "@/shared/components/illustrations";
import { useI18n } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

/** What the upload drop area shows. Shared with the how-to guide, so both look the same. */
export function DropZoneFace({ compact, active }: { compact: boolean; active?: boolean }) {
  const { t } = useI18n();

  return (
    <>
      <PrinterScene active={active} className={cn("w-auto shrink-0", compact ? "mb-1 h-16" : "mb-3 h-28 sm:h-32")} />
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
        {compact && <Plus className="size-4" aria-hidden="true" />}
        {t("drag_drop_title")}
      </span>
      <span className="text-xs text-pretty text-muted-foreground">{t("drag_drop_subtitle")}</span>
    </>
  );
}
