export type PrintableKind = "pdf" | "document" | "spreadsheet" | "presentation" | "text" | "image";
export type PreviewKind = "pdf" | "image" | "text" | "none";

export interface PrintableFileInfo {
  mime: string;
  kind: PrintableKind;
  preview: PreviewKind;
}

/**
 * Supported printable file extensions mapped to canonical MIME type, high-level kind,
 * and safe inline browser preview capability. Excludes design formats (.psd, .ai, .eps, .svg, .pub),
 * macro-enabled Office files, executables, scripts, HTML, and archives.
 */
export const PRINTABLE_FILE_TYPES: Record<string, PrintableFileInfo> = {
  ".pdf": { mime: "application/pdf", kind: "pdf", preview: "pdf" },
  ".xps": { mime: "application/vnd.ms-xpsdocument", kind: "document", preview: "none" },
  ".oxps": { mime: "application/oxps", kind: "document", preview: "none" },
  ".doc": { mime: "application/msword", kind: "document", preview: "none" },
  ".docx": {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    kind: "document",
    preview: "none",
  },
  ".rtf": { mime: "application/rtf", kind: "document", preview: "none" },
  ".xls": { mime: "application/vnd.ms-excel", kind: "spreadsheet", preview: "none" },
  ".xlsx": {
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    kind: "spreadsheet",
    preview: "none",
  },
  ".csv": { mime: "text/csv", kind: "spreadsheet", preview: "text" },
  ".ppt": { mime: "application/vnd.ms-powerpoint", kind: "presentation", preview: "none" },
  ".pptx": {
    mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    kind: "presentation",
    preview: "none",
  },
  ".odt": { mime: "application/vnd.oasis.opendocument.text", kind: "document", preview: "none" },
  ".ods": { mime: "application/vnd.oasis.opendocument.spreadsheet", kind: "spreadsheet", preview: "none" },
  ".odp": { mime: "application/vnd.oasis.opendocument.presentation", kind: "presentation", preview: "none" },
  ".odg": { mime: "application/vnd.oasis.opendocument.graphics", kind: "document", preview: "none" },
  ".pages": { mime: "application/vnd.apple.pages", kind: "document", preview: "none" },
  ".numbers": { mime: "application/vnd.apple.numbers", kind: "spreadsheet", preview: "none" },
  ".key": { mime: "application/vnd.apple.keynote", kind: "presentation", preview: "none" },
  ".txt": { mime: "text/plain", kind: "text", preview: "text" },
  ".md": { mime: "text/markdown", kind: "text", preview: "text" },
  ".png": { mime: "image/png", kind: "image", preview: "image" },
  ".jpg": { mime: "image/jpeg", kind: "image", preview: "image" },
  ".jpeg": { mime: "image/jpeg", kind: "image", preview: "image" },
  ".jfif": { mime: "image/jpeg", kind: "image", preview: "image" },
  ".webp": { mime: "image/webp", kind: "image", preview: "image" },
  ".gif": { mime: "image/gif", kind: "image", preview: "image" },
  ".bmp": { mime: "image/bmp", kind: "image", preview: "image" },
  ".avif": { mime: "image/avif", kind: "image", preview: "image" },
  ".tif": { mime: "image/tiff", kind: "image", preview: "none" },
  ".tiff": { mime: "image/tiff", kind: "image", preview: "none" },
  ".heic": { mime: "image/heic", kind: "image", preview: "none" },
  ".heif": { mime: "image/heif", kind: "image", preview: "none" },
};

/** Value for `<input type="file" accept={...}>`. */
export const PRINTABLE_ACCEPT_ATTRIBUTE = Object.keys(PRINTABLE_FILE_TYPES).join(",");

/** Extensions and MIME types for Web Share Target in `manifest.webmanifest`. */
export const PRINTABLE_SHARE_ACCEPT: string[] = [
  ...Object.keys(PRINTABLE_FILE_TYPES),
  "image/*",
  ...new Set(
    Object.values(PRINTABLE_FILE_TYPES)
      .filter((info) => info.kind !== "image")
      .map((info) => info.mime)
  ),
];

/** Returns lowercase dotted extension (e.g. ".docx"), or "" for dotfiles / extensionless names. */
export function getFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot > 0 ? fileName.slice(dot).toLowerCase() : "";
}

/** Returns registry metadata for a supported printable filename, or null if unsupported. */
export function getPrintableFileInfo(fileName: string): PrintableFileInfo | null {
  const ext = getFileExtension(fileName);
  if (!ext || !Object.hasOwn(PRINTABLE_FILE_TYPES, ext)) return null;
  return PRINTABLE_FILE_TYPES[ext];
}

export function isPrintableFile(fileName: string): boolean {
  return getPrintableFileInfo(fileName) !== null;
}

export function isImageFile(fileName: string): boolean {
  return getPrintableFileInfo(fileName)?.kind === "image";
}

export function getPreviewKind(fileName: string): PreviewKind {
  return getPrintableFileInfo(fileName)?.preview ?? "none";
}

/**
 * Derives safe server-side `Content-Type` and `Content-Disposition` from the filename extension.
 * Only PDFs, safe raster images, and plain text are served inline; everything else downloads as an attachment.
 */
export function getSafeServeMeta(fileName: string): {
  contentType: string;
  disposition: "inline" | "attachment";
} {
  const info = getPrintableFileInfo(fileName);
  if (!info) {
    return { contentType: "application/octet-stream", disposition: "attachment" };
  }
  if (info.preview === "text") {
    return { contentType: "text/plain; charset=utf-8", disposition: "inline" };
  }
  if (info.preview !== "none") {
    return { contentType: info.mime, disposition: "inline" };
  }
  return { contentType: info.mime, disposition: "attachment" };
}
