import React from "react";
import { isImageFile } from "@/shared/lib/printable-files";

/** A small folded-corner sheet with the file's extension printed on it. */
export function FileGlyph({ fileName, className = "" }: { fileName: string; className?: string }) {
  const dot = fileName.lastIndexOf(".");
  const ext = (dot >= 0 ? fileName.slice(dot + 1) : "file").toUpperCase().slice(0, 4);
  const isImage = isImageFile(fileName);
  return (
    <span className={`relative inline-flex h-11 w-9 shrink-0 ${className}`} aria-hidden="true">
      <svg viewBox="0 0 36 44" className="absolute inset-0 h-full w-full" fill="none">
        <path d="M2 4a3 3 0 0 1 3-3h18l11 11v27a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3Z" fill="var(--ill-fill)" stroke="var(--ill-line)" strokeWidth="1.5" />
        <path d="M23 1v8a3 3 0 0 0 3 3h8" stroke="var(--ill-line)" strokeWidth="1.5" />
      </svg>
      <span
        className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded-[3px] px-1 font-mono text-[8.5px] font-bold leading-[13px] tracking-wide ${
          isImage
            ? "bg-paint text-black"
            : "bg-foreground text-background"
        }`}
      >
        {ext}
      </span>
    </span>
  );
}

/** A file name whose stem truncates while the extension stays visible. */
export function FileName({ name, className = "" }: { name: string; className?: string }) {
  const dot = name.lastIndexOf(".");
  const [stem, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
  return (
    <span className={`flex min-w-0 ${className}`} title={name}>
      <span className="truncate">{stem}</span>
      <span className="shrink-0">{ext}</span>
    </span>
  );
}
