"use client";

// The guide's screens: the app's own components, filled with sample data.
import { useState, type ReactNode } from "react";
import { Bell, BellRing, Ticket as TicketIcon, X } from "lucide-react";
import { PaperTicket } from "@/features/ticket";
import { DropZoneFace, FileList, PrintSettings, type UploadFileItem } from "@/features/upload";
import { FileGlyph } from "@/shared/components/file-glyph";
import { StatusPlates, type PlateStage } from "@/shared/components/illustrations";
import { Button } from "@/shared/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import { useI18n } from "@/shared/lib/i18n";

const NAME = "Maria Santos";
const CODE = "PQ-123456";
const nothing = () => {};

function sample(changes: Partial<UploadFileItem> = {}): UploadFileItem {
  return {
    id: "sample",
    file: new File([new Uint8Array(240_000)], "School-project.pdf"),
    copies: 1,
    pages: "All",
    colorMode: "bw",
    paperSize: "A4",
    orientation: "portrait",
    doubleSided: false,
    notes: "",
    ...changes,
  };
}

const Panel = ({ children }: { children: ReactNode }) => <div className="rounded-xl bg-card p-5">{children}</div>;

/** A stand-in for the device's own "choose a file" window, which a web page cannot show or draw. */
function FilePicker({ picked }: { picked: boolean }) {
  const { t } = useI18n();
  return (
    <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/50 p-3">
      <div className="howto-popup w-full overflow-hidden rounded-xl bg-popover text-popover-foreground shadow-xl ring-1 ring-border">
        <div className="flex items-center justify-between border-b px-4 py-2.5 text-sm font-semibold">
          {t("howto_picker_title")}
          <X className="size-4 text-muted-foreground" aria-hidden="true" />
        </div>
        <ul className="p-1.5">
          {["School-project.pdf", "Resume.docx", "ID-photo.jpg"].map((name, i) => (
            <li
              key={name}
              data-demo={i === 0 ? "pick" : undefined}
              className={`flex items-center gap-3 rounded-md px-2.5 py-1.5 text-sm ${i === 0 && picked ? "bg-accent font-semibold" : ""}`}
            >
              <FileGlyph fileName={name} />
              <span className="truncate">{name}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-end gap-2 border-t p-2.5">
          <Button variant="ghost" size="sm">{t("howto_picker_cancel")}</Button>
          <Button size="sm" data-demo="open" disabled={!picked}>{t("howto_picker_open")}</Button>
        </div>
      </div>
    </div>
  );
}

// 0: the empty drop area. 1: picker open. 2: file picked. 3: the file is in the list.
function AddFiles({ frame }: { frame: number }) {
  const [item] = useState(sample);
  const added = frame > 2;
  return (
    <div className="relative min-h-[22rem]">
      <Panel>
        <div data-demo="drop" className="flex flex-col items-center gap-1 rounded-lg bg-background px-4 py-5 text-center">
          <DropZoneFace compact={added} />
        </div>
        {added && (
          <div className="mt-3" data-demo="files">
            <FileList items={[item]} selectedId={item.id} onSelect={nothing} onRemove={nothing} />
          </div>
        )}
      </Panel>
      {(frame === 1 || frame === 2) && <FilePicker picked={frame === 2} />}
    </div>
  );
}

function Settings({ frame }: { frame: number }) {
  const [item] = useState(sample);
  return (
    <Panel>
      <PrintSettings
        item={{ ...item, colorMode: frame > 0 ? "color" : "bw", copies: Math.max(1, frame) }}
        idPrefix="guide"
        fileCount={1}
        onChange={nothing}
        onApplyToAll={nothing}
      />
    </Panel>
  );
}

function Send({ frame }: { frame: number }) {
  const { t } = useI18n();
  const [now] = useState(() => Date.now());
  if (frame > 0) return <PaperTicket ticketCode={CODE} clientName={NAME} createdAt={now} totalFiles={1} />;
  return (
    <Panel>
      <Field>
        <FieldLabel>{t("full_name")}</FieldLabel>
        <Input value={NAME} readOnly className="h-11" />
        <FieldDescription>{t("name_hint")}</FieldDescription>
      </Field>
      <Button size="lg" className="mt-5 w-full" data-demo="send">
        <TicketIcon data-icon="inline-start" aria-hidden="true" />
        {t("submit_ticket")}
      </Button>
    </Panel>
  );
}

function Progress({ stage, children }: { stage: PlateStage; children?: ReactNode }) {
  const { t } = useI18n();
  return (
    <Panel>
      <p className="mb-4 text-[15px] font-semibold text-foreground">
        {t({ queued: "queued_status", printing: "currently_printing", done: "all_ready" }[stage])}
      </p>
      <StatusPlates stage={stage} labels={{ queued: t("stage_queued"), printing: t("stage_printing"), done: t("stage_done") }} />
      {children}
    </Panel>
  );
}

// 0: about to tap Notify me. 1: notifications on. 2: printing starts.
function Wait({ frame }: { frame: number }) {
  const { t } = useI18n();
  return (
    <Progress stage={frame > 1 ? "printing" : "queued"}>
      <div className="mt-5 border-t border-dashed pt-4">
        {frame > 0 ? (
          <p data-demo="on" className="flex items-center gap-2 text-[13px] font-medium text-foreground">
            <BellRing className="size-4 shrink-0 text-paint-ink" aria-hidden="true" />
            {t("notify_on")}
          </p>
        ) : (
          <Button variant="outline" className="h-11 w-full" data-demo="notify">
            <Bell data-icon="inline-start" aria-hidden="true" />
            {t("notify_button")}
          </Button>
        )}
      </div>
    </Progress>
  );
}

function PickUp({ frame }: { frame: number }) {
  const [now] = useState(() => Date.now());
  return (
    <div className="flex flex-col gap-3">
      <Progress stage={frame > 0 ? "done" : "printing"} />
      <div data-demo="ticket">
        <PaperTicket ticketCode={CODE} clientName={NAME} createdAt={now} totalFiles={1} />
      </div>
    </div>
  );
}

type Moment = { target: string; click?: boolean };

const click = (target: string): Moment => ({ target, click: true });
const look = (target: string): Moment => ({ target });
// The third fieldset is the colour choice; the copies "+" follows the number.
const COLOR = "fieldset:nth-of-type(3) [data-slot=toggle-group] > :last-child";
const MORE = "output + button";

/** One step: its screen, and what the pretend cursor does there. The screen's frame counts the moments done. */
export const STEPS: { Screen: (props: { frame: number }) => ReactNode; moments: Moment[] }[] = [
  { Screen: AddFiles, moments: [click('[data-demo="drop"]'), click('[data-demo="pick"]'), click('[data-demo="open"]'), look('[data-demo="files"]')] },
  { Screen: Settings, moments: [click(COLOR), click(MORE), click(MORE), look(MORE)] },
  { Screen: Send, moments: [click('[data-demo="send"]'), look(".marker")] },
  { Screen: Wait, moments: [click('[data-demo="notify"]'), look('[data-demo="on"]'), look('[aria-current="step"]')] },
  { Screen: PickUp, moments: [look('[aria-current="step"]'), look('[data-demo="ticket"] .marker')] },
];
