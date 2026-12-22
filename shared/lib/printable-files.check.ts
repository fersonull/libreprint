// Run: bun run shared/lib/printable-files.check.ts
import assert from "node:assert/strict";
import {
  PRINTABLE_ACCEPT_ATTRIBUTE,
  PRINTABLE_FILE_TYPES,
  PRINTABLE_SHARE_ACCEPT,
  getFileExtension,
  getPreviewKind,
  getPrintableFileInfo,
  getSafeServeMeta,
  isImageFile,
  isPrintableFile,
} from "./printable-files";

const expectedAllowed = [
  ".pdf",
  ".xps",
  ".oxps",
  ".doc",
  ".docx",
  ".rtf",
  ".xls",
  ".xlsx",
  ".csv",
  ".ppt",
  ".pptx",
  ".odt",
  ".ods",
  ".odp",
  ".odg",
  ".pages",
  ".numbers",
  ".key",
  ".txt",
  ".md",
  ".png",
  ".jpg",
  ".jpeg",
  ".jfif",
  ".webp",
  ".gif",
  ".bmp",
  ".avif",
  ".tif",
  ".tiff",
  ".heic",
  ".heif",
];

assert.equal(Object.keys(PRINTABLE_FILE_TYPES).length, 32);
for (const ext of expectedAllowed) {
  assert.ok(isPrintableFile(`sample${ext}`), `expected ${ext} to be allowed`);
  assert.ok(isPrintableFile(`report.v2${ext.toUpperCase()}`), `expected uppercase multi-dot ${ext} to be allowed`);
  assert.ok(PRINTABLE_ACCEPT_ATTRIBUTE.split(",").includes(ext), `expected ${ext} in accept attribute`);
  assert.ok(PRINTABLE_SHARE_ACCEPT.includes(ext), `expected ${ext} in share target accept list`);
}
assert.ok(PRINTABLE_SHARE_ACCEPT.includes("image/*"));
assert.ok(PRINTABLE_SHARE_ACCEPT.includes("application/pdf"));
assert.ok(PRINTABLE_SHARE_ACCEPT.includes("text/plain"));

const expectedRejected = [
  "flyer.psd",
  "logo.ai",
  "vector.eps",
  "icon.svg",
  "brochure.pub",
  "macro.docm",
  "macro.xlsm",
  "macro.pptm",
  "installer.exe",
  "script.bat",
  "setup.ps1",
  "payload.js",
  "page.html",
  "bundle.zip",
  "clip.mp4",
  "README",
  ".gitignore",
  "toString",
];

for (const name of expectedRejected) {
  assert.equal(isPrintableFile(name), false, `expected ${name} to be rejected`);
  assert.equal(getPrintableFileInfo(name), null, `expected null info for ${name}`);
}

assert.equal(getFileExtension("README"), "");
assert.equal(getFileExtension(".gitignore"), "");
assert.equal(getFileExtension("report.final.XLSX"), ".xlsx");

assert.equal(isImageFile("photo.webp"), true);
assert.equal(isImageFile("photo.HEIC"), true);
assert.equal(isImageFile("photo.jfif"), true);
assert.equal(isImageFile("sheet.xlsx"), false);

assert.equal(getPreviewKind("doc.pdf"), "pdf");
assert.equal(getPreviewKind("pic.png"), "image");
assert.equal(getPreviewKind("pic.webp"), "image");
assert.equal(getPreviewKind("pic.jfif"), "image");
assert.equal(getPreviewKind("pic.avif"), "image");
assert.equal(getPreviewKind("notes.txt"), "text");
assert.equal(getPreviewKind("data.csv"), "text");
assert.equal(getPreviewKind("readme.md"), "text");
assert.equal(getPreviewKind("doc.docx"), "none");
assert.equal(getPreviewKind("sheet.xlsx"), "none");
assert.equal(getPreviewKind("slides.pptx"), "none");
assert.equal(getPreviewKind("photo.heic"), "none");
assert.equal(getPreviewKind("scan.tiff"), "none");

assert.deepEqual(getSafeServeMeta("doc.pdf"), { contentType: "application/pdf", disposition: "inline" });
assert.deepEqual(getSafeServeMeta("pic.webp"), { contentType: "image/webp", disposition: "inline" });
assert.deepEqual(getSafeServeMeta("notes.txt"), { contentType: "text/plain; charset=utf-8", disposition: "inline" });
assert.deepEqual(getSafeServeMeta("data.csv"), { contentType: "text/plain; charset=utf-8", disposition: "inline" });
assert.deepEqual(getSafeServeMeta("readme.md"), { contentType: "text/plain; charset=utf-8", disposition: "inline" });
assert.deepEqual(getSafeServeMeta("doc.docx"), {
  contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  disposition: "attachment",
});
assert.deepEqual(getSafeServeMeta("sheet.xlsx"), {
  contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  disposition: "attachment",
});
assert.deepEqual(getSafeServeMeta("photo.heic"), { contentType: "image/heic", disposition: "attachment" });
assert.deepEqual(getSafeServeMeta("bad.html"), { contentType: "application/octet-stream", disposition: "attachment" });
assert.deepEqual(getSafeServeMeta("icon.svg"), { contentType: "application/octet-stream", disposition: "attachment" });

console.log("printable-files ok");
