"use client";

import React, { useEffect, useState, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { X, AlertCircle, Ticket as TicketIcon } from "lucide-react";
import { useI18n } from "@/shared/lib/i18n";
import { shopFetch, useShop } from "@/shared/lib/shop";
import { toast, Toaster } from "@/shared/components/toast";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
import { cn } from "@/shared/lib/utils";
import { Alert, AlertAction, AlertDescription } from "@/shared/components/ui/alert";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import { Separator } from "@/shared/components/ui/separator";
import { Spinner } from "@/shared/components/ui/spinner";
import { DropZoneFace } from "./drop-zone-face";
import { FileList } from "./file-list";
import { FileName } from "@/shared/components/file-glyph";
import { PrintSettings } from "./print-settings";
import { SheetPreview } from "./sheet-preview";
import { clearDraft, loadDraft, saveDraft } from "./draft";
import { MAX_CONTACT_LENGTH, MAX_FILE_SIZE_BYTES, MAX_TOTAL_UPLOAD_BYTES, RETENTION_DAYS } from "./limits";
import { isPrintableFile, PRINTABLE_ACCEPT_ATTRIBUTE } from "@/shared/lib/printable-files";
import { consumeSharedFiles, stripSharedQuery } from "@/shared/lib/shared-files";

export type PaperSize = "Short (Letter)" | "A4" | "Long (Legal)" | "A3";
export type Orientation = "portrait" | "landscape";

export interface UploadFileItem {
  id: string;
  file: File;
  copies: number;
  pages: string;
  colorMode: "bw" | "color";
  paperSize: PaperSize;
  orientation: Orientation;
  doubleSided: boolean;
  notes: string;
}

export function UploadForm() {
  const router = useRouter();
  const pathname = usePathname();
  const shop = useShop();
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [clientName, setClientName] = useState("");
  const [contact, setContact] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [consentMissing, setConsentMissing] = useState(false);
  const consentRef = useRef<HTMLButtonElement>(null);
  const [fileList, setFileList] = useState<UploadFileItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Alert confirmation dialog for clearing files
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const prepareIncomingFiles = (incomingFiles: FileList | File[], existing: UploadFileItem[]) => {
    const validItems: UploadFileItem[] = [];
    const rejected: string[] = [];
    const errors: string[] = [];
    let totalSize = existing.reduce((total, item) => total + item.file.size, 0);

    Array.from(incomingFiles).forEach((file) => {
      if (!isPrintableFile(file.name)) {
        rejected.push(file.name);
        return;
      }

      const duplicate =
        existing.some((item) => item.file.name === file.name && item.file.size === file.size) ||
        validItems.some((item) => item.file.name === file.name && item.file.size === file.size);
      if (duplicate) return;
      if (file.size > MAX_FILE_SIZE_BYTES) {
        errors.push(t("file_size_limit"));
        return;
      }
      if (totalSize + file.size > MAX_TOTAL_UPLOAD_BYTES) {
        errors.push(t("total_upload_limit"));
        return;
      }

      validItems.push({
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        file,
        copies: 1,
        pages: "All",
        colorMode: "bw",
        paperSize: "A4",
        orientation: "portrait",
        doubleSided: false,
        notes: "",
      });
      totalSize += file.size;
    });

    if (rejected.length > 0) {
      errors.push(t("unsupported_files").replace("{files}", rejected.join(", ")));
    }
    return { validItems, error: errors.length > 0 ? [...new Set(errors)].join(" ") : null };
  };

  const handleFiles = (incomingFiles: FileList | File[] | null, baseList?: UploadFileItem[]) => {
    if (!incomingFiles || incomingFiles.length === 0) return;
    setErrorMessage(null);

    const { validItems, error } = prepareIncomingFiles(incomingFiles, baseList ?? fileList);
    if (error) setErrorMessage(error);

    if (validItems.length > 0) {
      setFileList((prev) => [...prev, ...validItems]);
      setSelectedId(validItems[0].id);
    }
  };

  const handleFilesRef = useRef(handleFiles);
  useEffect(() => {
    handleFilesRef.current = handleFiles;
  });

  // What was typed and chosen survives a refresh, and is not shown to the next shop.
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    let alive = true;
    Promise.all([loadDraft(shop.id), consumeSharedFiles()]).then(([draft, shared]) => {
      if (!alive) return;
      const baseFiles = draft?.files ?? [];
      if (draft) {
        // Only into a form still untouched, so a fast typist is not overwritten.
        setClientName((name) => name || draft.clientName);
        setContact((now) => now || draft.contact);
        setFileList((list) => (list.length > 0 ? list : draft.files));
        setSelectedId((id) => id ?? draft.selectedId);
      }
      if (shared.length > 0) {
        handleFilesRef.current(shared, baseFiles);
      }
      stripSharedQuery();
      setRestored(true);
    });
    return () => {
      alive = false;
    };
  }, [shop.id]);

  // Picks up files shared into the app while this upload view stayed mounted behind another tab.
  useEffect(() => {
    if (!restored || pathname !== "/upload") return;
    const pull = () => {
      if (document.visibilityState !== "visible") return;
      void consumeSharedFiles().then((shared) => {
        if (shared.length > 0) handleFilesRef.current(shared);
        stripSharedQuery();
      });
    };
    pull();
    window.addEventListener("focus", pull);
    document.addEventListener("visibilitychange", pull);
    return () => {
      window.removeEventListener("focus", pull);
      document.removeEventListener("visibilitychange", pull);
    };
  }, [restored, pathname, shop.id]);

  useEffect(() => {
    if (!restored) return;
    const wait = setTimeout(() => {
      if (fileList.length === 0 && !clientName.trim() && !contact.trim()) void clearDraft(shop.id);
      else void saveDraft(shop.id, { clientName, contact, files: fileList, selectedId });
    }, 400);
    return () => clearTimeout(wait);
  }, [restored, shop.id, clientName, contact, fileList, selectedId]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const updateItem = (id: string, updates: Partial<UploadFileItem>) => {
    setFileList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const removeFile = (id: string) => {
    setFileList((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!clientName.trim()) {
      setErrorMessage(t("name_hint"));
      return;
    }

    if (fileList.length === 0) {
      setErrorMessage(t("select_docs"));
      return;
    }

    if (!agreed) {
      setConsentMissing(true);
      toast(t("privacy_required"), "error");
      consentRef.current?.focus();
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("clientName", clientName.trim());
      if (contact.trim()) formData.append("contact", contact.trim());
      formData.append("privacyConsent", "yes");

      const fileOptions: {
          copies: number;
          pages: string;
          colorMode: "bw" | "color";
          paperSize: PaperSize;
          orientation: Orientation;
          doubleSided: boolean;
          notes: string;
        }[] = [];

      fileList.forEach((item) => {
        formData.append("files", item.file);
        fileOptions.push({
          copies: item.copies,
          pages: item.pages,
          colorMode: item.colorMode,
          paperSize: item.paperSize,
          orientation: item.orientation,
          doubleSided: item.doubleSided,
          notes: item.notes,
        });
      });

      formData.append("fileOptions", JSON.stringify(fileOptions));

      const res = await shopFetch(shop, "/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || t("upload_failed"));
      }

      // The form stays mounted behind the ticket page, so it is emptied here; the next visit starts fresh.
      setFileList([]);
      setSelectedId(null);
      setClientName("");
      setContact("");
      setAgreed(false);
      setIsSubmitting(false);
      void clearDraft(shop.id);
      router.push(shop.ticketHref(data.ticketCode || data.ticketId));
    } catch (err: unknown) {
      // fetch throws a TypeError when the shop cannot be reached at all.
      const message = err instanceof TypeError ? t("shop_unreachable") : err instanceof Error ? err.message : t("unexpected_error");
      setErrorMessage(message);
      setIsSubmitting(false);
    }
  };

  const selected = fileList.find((item) => item.id === selectedId) ?? fileList[0] ?? null;

  // Copies the chosen document's print choices (not its notes) onto every file.
  const applyToAll = () => {
    if (!selected) return;
    const { copies, pages, colorMode, paperSize, orientation, doubleSided } = selected;
    setFileList((prev) =>
      prev.map((item) => ({ ...item, copies, pages, colorMode, paperSize, orientation, doubleSided }))
    );
  };

  const handleRemove = (id: string) => {
    if (id === selected?.id) {
      const index = fileList.findIndex((item) => item.id === id);
      const next = fileList[index + 1] ?? fileList[index - 1] ?? null;
      setSelectedId(next?.id ?? null);
    }
    removeFile(id);
  };

  const fileCountLabel = `${fileList.length} ${fileList.length === 1 ? t("files_one") : t("files_other")}`;

  const preview = (item: UploadFileItem | null) => (
    <SheetPreview
      paperSize={item?.paperSize ?? "A4"}
      orientation={item?.orientation ?? "portrait"}
      colorMode={item?.colorMode ?? "bw"}
      doubleSided={item?.doubleSided ?? false}
      copies={item?.copies ?? 1}
      label={t("preview_label")}
      empty={!item}
    />
  );

  const submitButton = (className?: string) => (
    <Button
      type="submit"
      size="lg"
      disabled={isSubmitting || fileList.length === 0}
      className={className}
    >
      {isSubmitting ? (
        <>
          <Spinner data-icon="inline-start" />
          {t("submitting")}
        </>
      ) : (
        <>
          <TicketIcon data-icon="inline-start" aria-hidden="true" />
          {t("submit_ticket")}
          {fileList.length > 0 && <span className="font-normal opacity-70">· {fileCountLabel}</span>}
        </>
      )}
    </Button>
  );

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-6"
    >
      {/* Left: who is printing, and what */}
      <Card className="gap-0 py-0">
        {errorMessage && (
          <Alert variant="destructive" className="rounded-none border-b px-5 py-4 sm:px-6">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{errorMessage}</AlertDescription>
            <AlertAction>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setErrorMessage(null)}
                aria-label={t("dismiss")}
              >
                <X />
              </Button>
            </AlertAction>
          </Alert>
        )}

        <div className="px-5 py-6 sm:px-6">
          <Field>
            <FieldLabel htmlFor="clientName">{t("full_name")}</FieldLabel>
            <Input
              id="clientName"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder={t("name_placeholder")}
              required
              autoComplete="name"
              aria-describedby="clientName-hint"
              className="h-11 sm:h-10"
            />
            <FieldDescription id="clientName-hint">{t("name_hint")}</FieldDescription>
          </Field>
          <Field className="mt-4">
            <FieldLabel htmlFor="contact">{t("contact_label")}</FieldLabel>
            <Input
              id="contact"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder={t("contact_placeholder")}
              maxLength={MAX_CONTACT_LENGTH}
              autoComplete="off"
              aria-describedby="contact-hint"
              className="h-11 sm:h-10"
            />
            <FieldDescription id="contact-hint">{t("contact_hint")}</FieldDescription>
          </Field>
          <label className={cn("mt-5 flex cursor-pointer items-start gap-3 text-sm", consentMissing ? "text-destructive" : "text-muted-foreground")}>
            <Checkbox
              ref={consentRef}
              checked={agreed}
              onCheckedChange={(on) => {
                setAgreed(on === true);
                setConsentMissing(false);
              }}
              aria-invalid={consentMissing}
              className="mt-px"
            />
            <span className="text-pretty">{t("privacy_consent").replace("{days}", String(RETENTION_DAYS))}</span>
          </label>
        </div>

        <Separator />

        <section className="flex flex-col gap-4 px-5 py-6 sm:px-6" aria-labelledby="docs-heading">
          <div className="flex min-h-8 items-center justify-between gap-3">
            <h2 id="docs-heading" className="flex items-center gap-2 font-medium text-foreground">
              {t("your_documents")}
              {fileList.length > 0 && (
                <Badge variant="secondary" className="font-mono tabular-nums">
                  {fileList.length}
                </Badge>
              )}
            </h2>
            {fileList.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmClearOpen(true)}
                className="-mr-2 h-11 text-muted-foreground lg:hidden"
              >
                {t("clear_all")}
              </Button>
            )}
          </div>

          <label
            htmlFor="upload-files"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg bg-background text-center transition-shadow focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-paint-ink",
              fileList.length > 0 ? "px-4 py-5" : "px-6 pt-6 pb-8",
              isDragging && "ring-2 ring-paint"
            )}
          >
            <input
              ref={fileInputRef}
              id="upload-files"
              type="file"
              multiple
              accept={PRINTABLE_ACCEPT_ATTRIBUTE}
              onChange={(e) => {
                handleFiles(e.target.files);
                e.currentTarget.value = "";
              }}
              className="sr-only"
            />
            <DropZoneFace compact={fileList.length > 0} active={isDragging} />
          </label>

          {fileList.length > 0 && (
            <FileList
              items={fileList}
              selectedId={selected?.id ?? null}
              onSelect={setSelectedId}
              onRemove={handleRemove}
              renderSelected={(item) => (
                <div className="flex flex-col gap-5">
                  <div className="rounded-md bg-muted/50 px-3 pt-3 pb-2">{preview(item)}</div>
                  <PrintSettings
                    key={item.id}
                    item={item}
                    idPrefix="m"
                    fileCount={fileList.length}
                    onChange={(updates) => updateItem(item.id, updates)}
                    onApplyToAll={applyToAll}
                  />
                </div>
              )}
            />
          )}
        </section>
      </Card>

      {/* Right: settings for the chosen document (desktop only) */}
      <Card className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] gap-0 py-0 lg:flex">
        <CardHeader className="border-b py-4 [.border-b]:pb-4">
          <CardTitle>{t("print_settings")}</CardTitle>
          <CardDescription className="min-w-0">
            {selected ? <FileName name={selected.file.name} /> : t("settings_empty")}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto py-5">
          <div className="rounded-md bg-muted/50 px-4 pt-4 pb-3">{preview(selected)}</div>
          {selected && (
            <PrintSettings
              key={selected.id}
              item={selected}
              idPrefix="d"
              fileCount={fileList.length}
              onChange={(updates) => updateItem(selected.id, updates)}
              onApplyToAll={applyToAll}
            />
          )}
        </CardContent>

        <CardFooter className="gap-2 border-t py-4">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => setConfirmClearOpen(true)}
            disabled={fileList.length === 0 || isSubmitting}
          >
            {t("clear_all")}
          </Button>
          {submitButton("flex-1")}
        </CardFooter>
      </Card>

      {/* Phones and tablets: keep the main action in reach, over a fade so the page shows through above it */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-linear-to-t from-background from-25% via-background/80 via-55% to-transparent px-4 pt-12 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        {/* Solid behind the button: a disabled one is see-through. */}
        <div className="pointer-events-auto mx-auto max-w-2xl rounded-full bg-background">{submitButton("w-full")}</div>
      </div>

      <Toaster />

      <ConfirmDialog
        isOpen={confirmClearOpen}
        title={t("clear_all_title")}
        message={t("clear_all_msg")}
        confirmLabel={t("clear_all_confirm")}
        cancelLabel={t("clear_all_cancel")}
        onConfirm={() => {
          setFileList([]);
          setSelectedId(null);
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </form>
  );
}
