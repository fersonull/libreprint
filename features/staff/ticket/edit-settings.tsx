"use client";

import { useState } from "react";
import type { PrintFile } from "@/shared/server/db";
import { SegmentedToggle } from "@/shared/components/segmented-toggle";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

/** Corrects a document's print settings. `onSave` answers with what was wrong, or null once saved. */
export function EditSettings({ file, onSave, onClose }: { file: PrintFile; onSave: (changes: object) => Promise<string | null>; onClose: () => void }) {
  const [paperSize, setPaperSize] = useState(file.paper_size || "A4");
  const [orientation, setOrientation] = useState(file.orientation || "portrait");
  const [colorMode, setColorMode] = useState(file.color_mode || "bw");
  const [sides, setSides] = useState<"1" | "2">(file.double_sided ? "2" : "1");
  const [copies, setCopies] = useState(String(file.copies || 1));
  const [pages, setPages] = useState(file.pages || "All");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="flex flex-col gap-4 border-b p-4 sm:p-5"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        const problem = await onSave({ paperSize, orientation, colorMode, doubleSided: sides === "2", copies: Number(copies), pages });
        setBusy(false);
        if (problem) setError(problem);
        else onClose();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Row label="Paper">
          <SegmentedToggle
            label="Paper"
            value={paperSize}
            onChange={setPaperSize}
            options={[
              { value: "Short (Letter)", label: "Short" },
              { value: "A4", label: "A4" },
              { value: "Long (Legal)", label: "Long" },
              { value: "A3", label: "A3" },
            ]}
          />
        </Row>
        <Row label="Orientation">
          <SegmentedToggle
            label="Orientation"
            value={orientation}
            onChange={setOrientation}
            options={[
              { value: "portrait", label: "Portrait" },
              { value: "landscape", label: "Landscape" },
            ]}
          />
        </Row>
        <Row label="Color">
          <SegmentedToggle
            label="Color"
            value={colorMode}
            onChange={setColorMode}
            options={[
              { value: "bw", label: "Black & white" },
              { value: "color", label: "Color" },
            ]}
          />
        </Row>
        <Row label="Sides">
          <SegmentedToggle
            label="Sides"
            value={sides}
            onChange={setSides}
            options={[
              { value: "1", label: "Single-sided" },
              { value: "2", label: "Back-to-back" },
            ]}
          />
        </Row>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-muted-foreground">Copies</span>
          <Input type="number" min={1} max={50} required value={copies} onChange={(e) => setCopies(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-muted-foreground">Pages</span>
          <Input value={pages} placeholder="All, or 1-3, 5" onChange={(e) => setPages(e.target.value)} />
        </label>
      </div>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" className="h-11 sm:h-9" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" className="h-11 sm:h-9" disabled={busy}>
          Save
        </Button>
      </div>
    </form>
  );
}
