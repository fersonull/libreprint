export type FileOptions = {
  copies?: number;
  colorMode?: "bw" | "color";
  paperSize?: "Short (Letter)" | "A4" | "Long (Legal)" | "A3";
  orientation?: "portrait" | "landscape";
  doubleSided?: boolean;
  pages?: string;
  notes?: string;
};

/** What is wrong with a document's print settings, if anything. These arrive from the network. */
export function printOptionsError(option: FileOptions): "settings" | "pages" | null {
  if (
    (option.copies !== undefined && (typeof option.copies !== "number" || !Number.isInteger(option.copies) || option.copies < 1 || option.copies > 50)) ||
    (option.colorMode !== undefined && option.colorMode !== "bw" && option.colorMode !== "color") ||
    (option.paperSize !== undefined && !["Short (Letter)", "A4", "Long (Legal)", "A3"].includes(option.paperSize)) ||
    (option.orientation !== undefined && option.orientation !== "portrait" && option.orientation !== "landscape") ||
    (option.doubleSided !== undefined && typeof option.doubleSided !== "boolean") ||
    (option.pages !== undefined && typeof option.pages !== "string") ||
    (option.notes !== undefined && (typeof option.notes !== "string" || option.notes.length > 120))
  ) {
    return "settings";
  }
  const pages = option.pages?.trim() || "All";
  return pages.toLowerCase() !== "all" && !/^\d+(?:\s*[-,]\s*\d+)*$/.test(pages) ? "pages" : null;
}
