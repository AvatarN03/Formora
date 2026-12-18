"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";

import { DragDropProvider } from "@dnd-kit/react";
import { EyeOff, Globe, MoreVertical } from "lucide-react";

import Designer from "@/components/builder/Designer";
import DragOverlayWrapper from "@/components/builder/DragOverlayWrapper";
import ExpiryControl from "@/components/builder/ExpiryControl";
import { InlineEditableText } from "@/components/builder/InlineEditableText";
import PreviewDialogBtn from "@/components/builder/PreviewDialogBtn";
import PublishFormBtn, {
  PublishConfirmDialog,
  PublishedFormDialog,
} from "@/components/builder/PublishFormBtn";
import RateLimitControl from "@/components/builder/RateLimitControl";
import ResponsePolicyControl from "@/components/builder/ResponsePolicyControl";
import SaveFormBtn from "@/components/builder/SaveFormBtn";
import {
  UnsavedChangesDialog,
  useUnsavedChangesGuard,
} from "@/components/builder/UnsavedChangesGuard";
import { ThemeLogo } from "@/components/custom/theme-logo";
import { ThemeToggle } from "@/components/custom/theme-toggle";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import {
  saveFormContent,
  unpublishForm,
  updateFormDescription,
  updateFormName,
} from "@/actions/form";

import { isFormExpired } from "@/lib/form-expiry";
import {
  canPublishForm,
  getPublishedFormLimitMessage,
} from "@/lib/form-limits";
import { parseFormElements } from "@/lib/form-validation";

import {
  FORM_DESCRIPTION_MAX_LENGTH,
  FORM_NAME_MAX_LENGTH,
} from "@/schemas/form";
import type { Form } from "@prisma/client";
import type { FormElementInstance } from "@/components/builder/FormElements";
import type { FormResponsePolicy } from "@/lib/response-policies";

const FormPreview = dynamic(() => import("@/components/builder/FormPreview"), {
  loading: () => (
    <div className="mx-auto w-full max-w-2xl rounded-2xl border border-border/70 bg-card p-6 shadow-xs sm:p-8">
      <div className="h-7 w-48 animate-pulse rounded-md bg-muted" />
      <div className="mt-3 h-4 w-72 max-w-full animate-pulse rounded-md bg-muted/70" />
      <div className="mt-8 space-y-5">
        <div className="h-10 w-full animate-pulse rounded-lg bg-muted/60" />
        <div className="h-10 w-full animate-pulse rounded-lg bg-muted/60" />
        <div className="h-24 w-full animate-pulse rounded-lg bg-muted/50" />
      </div>
    </div>
  ),
});

export type FormBuilderData = Pick<
  Form,
  | "id"
  | "name"
  | "description"
  | "published"
  | "expiresAt"
  | "responsePolicy"
  | "rateLimitPerHour"
  | "content"
  | "publishedContent"
>;

const FormBuilder = ({
  form,
  publishedFormsCount = 0,
}: {
  form: FormBuilderData;
  publishedFormsCount?: number;
}) => {
  const [formName, setFormName] = useState(form.name);
  const [formDescription, setFormDescription] = useState(form.description);
  const [isUnpublishing, setIsUnpublishing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isPublished, setIsPublished] = useState(form.published);
  const [expiresAt, setExpiresAt] = useState<Date | null>(
    form.expiresAt ? new Date(form.expiresAt) : null,
  );
  const [publishedCount, setPublishedCount] = useState(publishedFormsCount);
  const [responsePolicy, setResponsePolicy] = useState<FormResponsePolicy>(
    form.responsePolicy ?? "ONE_PER_BROWSER",
  );
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);

  // Track "saved snapshot" to detect unsaved changes
  const [savedContent, setSavedContent] = useState(form.content);
  const [publishedContent, setPublishedContent] = useState(
    form.publishedContent ?? form.content,
  );
  const [elements, setElements] = useState<FormElementInstance[]>(() =>
    parseFormElements(form.content),
  );

  const currentContent = useMemo(() => JSON.stringify(elements), [elements]);
  const hasUnsavedChanges = currentContent !== savedContent;
  const hasUnpublishedChanges = isPublished && currentContent !== publishedContent;
  const isExpired = isPublished && isFormExpired(expiresAt);
  const isLive = isPublished && !isExpired;
  const publishBlocked = !canPublishForm(publishedCount, isLive);

  const [syncedForm, setSyncedForm] = useState({
    name: form.name,
    description: form.description,
    published: form.published,
    expiresAt: form.expiresAt ? new Date(form.expiresAt).getTime() : null,
    publishedFormsCount,
    responsePolicy: form.responsePolicy,
    content: form.content,
    publishedContent: form.publishedContent,
  });

  const incomingExpiresMs = form.expiresAt ? new Date(form.expiresAt).getTime() : null;

  if (
    syncedForm.name !== form.name ||
    syncedForm.description !== form.description ||
    syncedForm.published !== form.published ||
    syncedForm.expiresAt !== incomingExpiresMs ||
    syncedForm.publishedFormsCount !== publishedFormsCount ||
    syncedForm.responsePolicy !== form.responsePolicy ||
    syncedForm.content !== form.content ||
    syncedForm.publishedContent !== form.publishedContent
  ) {
    setSyncedForm({
      name: form.name,
      description: form.description,
      published: form.published,
      expiresAt: incomingExpiresMs,
      publishedFormsCount,
      responsePolicy: form.responsePolicy,
      content: form.content,
      publishedContent: form.publishedContent,
    });
    if (syncedForm.name !== form.name) setFormName(form.name);
    if (syncedForm.description !== form.description) {
      setFormDescription(form.description);
    }
    if (syncedForm.published !== form.published) setIsPublished(form.published);
    if (syncedForm.expiresAt !== incomingExpiresMs) {
      setExpiresAt(form.expiresAt ? new Date(form.expiresAt) : null);
    }
    if (syncedForm.publishedFormsCount !== publishedFormsCount) {
      setPublishedCount(publishedFormsCount);
    }
    if (syncedForm.responsePolicy !== form.responsePolicy) {
      setResponsePolicy(form.responsePolicy ?? "ONE_PER_BROWSER");
    }
    if (
      syncedForm.publishedContent !== form.publishedContent ||
      syncedForm.content !== form.content
    ) {
      setPublishedContent(form.publishedContent ?? form.content);
    }
    if (syncedForm.content !== form.content && currentContent === savedContent) {
      setSavedContent(form.content);
      setElements(parseFormElements(form.content));
    }
  }

  const isSavingRef = useRef(false);

  /* ── Save helper (shared by Save button, Ctrl/Cmd+S, and unsaved-changes guard) ── */
  const handleSave = useCallback(async () => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);
    try {
      await saveFormContent(String(form.id), currentContent);
      setSavedContent(currentContent);
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  }, [form.id, currentContent]);

  const saveShortcutRef = useRef({ hasUnsavedChanges, handleSave });
  useEffect(() => {
    saveShortcutRef.current = { hasUnsavedChanges, handleSave };
  }, [hasUnsavedChanges, handleSave]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        const { hasUnsavedChanges: dirty, handleSave: save } = saveShortcutRef.current;
        if (!dirty || isSavingRef.current) return;
        void save()
          .then(() => {
            toast.add({
              title: "Form saved",
              description: "Your form structure is up to date.",
              type: "success",
            });
          })
          .catch(() => {
            toast.add({
              title: "Unable to save form",
              description: "Please try again.",
              type: "error",
            });
          });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  /* ── Unsaved changes guard ── */
  const {
    checkAndNavigate,
    dialogOpen,
    handleSaveAndNavigate,
    handleDiscard,
    handleCancel,
    isSaving: isSavingGuard,
  } = useUnsavedChangesGuard({
    hasUnsavedChanges,
    onSave: handleSave,
    onDiscard: () => {
      setSavedContent(currentContent); // mark clean so no double guard
    },
  });

  const saveFormName = async (nextName: string) => {
    try {
      const savedName = await updateFormName(String(form.id), nextName);
      setFormName(savedName);
      return true;
    } catch (error) {
      toast.add({
        title: "Unable to rename form",
        description: error instanceof Error ? error.message : "Please try again.",
        type: "error",
      });
      return false;
    }
  };

  const saveFormDescription = async (nextDescription: string) => {
    try {
      const saved = await updateFormDescription(String(form.id), nextDescription);
      setFormDescription(saved);
      toast.add({
        title: "Description updated",
        type: "success",
      });
      return true;
    } catch (error) {
      toast.add({
        title: "Unable to update description",
        description: error instanceof Error ? error.message : "Please try again.",
        type: "error",
      });
      return false;
    }
  };

  const handleUnpublish = async () => {
    setIsUnpublishing(true);
    try {
      await unpublishForm(String(form.id));
      if (isLive) {
        setPublishedCount((count) => Math.max(0, count - 1));
      }
      setIsPublished(false);
      setExpiresAt(null);
      toast.add({
        title: "Form unpublished",
        description: "The public link is now paused until you publish again.",
        type: "success",
      });
    } catch (error) {
      toast.add({
        title: "Unable to unpublish form",
        description: error instanceof Error ? error.message : "Please try again.",
        type: "error",
      });
    } finally {
      setIsUnpublishing(false);
    }
  };

  const openPublishDialog = () => {
    if (publishBlocked && !isLive) {
      toast.add({
        title: "Live form limit reached",
        description: getPublishedFormLimitMessage(),
        type: "error",
      });
      return;
    }
    setPublishDialogOpen(true);
  };

  return (
    <>
      {/* Unsaved changes dialog — rendered outside DragDropProvider so it's always accessible */}
      <UnsavedChangesDialog
        open={dialogOpen}
        isSaving={isSavingGuard}
        onSave={() => void handleSaveAndNavigate()}
        onDiscard={handleDiscard}
        onCancel={handleCancel}
      />

      <PublishConfirmDialog
        open={publishDialogOpen}
        onOpenChange={setPublishDialogOpen}
        formId={String(form.id)}
        elements={elements}
        isRepublish={isPublished}
        isExpired={isExpired}
        currentExpiresAt={expiresAt}
        publishBlocked={publishBlocked}
        onPublished={(publicURL, nextExpiresAt) => {
          setSavedContent(currentContent);
          setPublishedContent(currentContent);
          if (!isLive && !isFormExpired(nextExpiresAt)) {
            setPublishedCount((count) => count + 1);
          }
          setIsPublished(true);
          setExpiresAt(nextExpiresAt);
          setPublishedUrl(publicURL);
        }}
      />

      <PublishedFormDialog
        publicUrl={publishedUrl}
        onClose={() => setPublishedUrl(null)}
      />

      <DragDropProvider>
        <main className="flex min-h-screen flex-col bg-background text-foreground">
          {/* Tier 1: Minimal Top Chrome */}
          <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
            <div className="mx-auto flex w-full max-w-384 items-center justify-between gap-3 px-4 py-2.5 sm:gap-4 sm:px-6 lg:px-10">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        onClick={() => checkAndNavigate("/console")}
                        className="flex items-center gap-2.5 rounded-lg px-0 py-1 text-foreground transition-colors hover:bg-muted sm:px-1.5"
                        aria-label="Back to console"
                      />
                    }
                  >
                    <span className="relative flex size-8 shrink-0 items-center justify-center">
                      <ThemeLogo />
                    </span>
                    <span className="hidden font-mono text-base font-semibold uppercase tracking-[0.04em] text-foreground sm:inline">
                      FORMORA
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Back to console</TooltipContent>
                </Tooltip>
              </TooltipProvider>

              <div className="flex shrink-0 items-center gap-2">
                {/* Desktop: inline Publish / Republish / Unpublish controls */}
                <ButtonGroup className="hidden shrink-0 [--radius-4xl:var(--radius)] sm:inline-flex">
                  {isPublished && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleUnpublish()}
                      disabled={isUnpublishing}
                      className="h-8 gap-1.5 rounded-lg border-border/70 bg-card/60 px-3 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <EyeOff className="size-3.5" />
                      <span>{isUnpublishing ? "Pausing..." : "Unpublish"}</span>
                    </Button>
                  )}

                  {(!isPublished || hasUnpublishedChanges || isExpired) && (
                    <PublishFormBtn
                      elements={elements}
                      isRepublish={isPublished}
                      isExpired={isExpired}
                      publishBlocked={publishBlocked}
                      onClick={openPublishDialog}
                    />
                  )}
                </ButtonGroup>

                {/* Mobile: compact dropdown menu for Publish / Republish / Unpublish */}
                <div className="sm:hidden">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          aria-label="Publish actions"
                          className="size-8 rounded-lg border-border/70 bg-card/80 text-foreground shadow-2xs hover:bg-muted"
                        />
                      }
                    >
                      <MoreVertical className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="min-w-44">
                      {(!isPublished || hasUnpublishedChanges || isExpired) && (
                        <DropdownMenuItem
                          disabled={elements.length === 0}
                          aria-disabled={publishBlocked && !isLive}
                          className={
                            publishBlocked && !isLive
                              ? "cursor-not-allowed opacity-50"
                              : undefined
                          }
                          onClick={openPublishDialog}
                        >
                          <Globe className="text-primary" />
                          <span>{isPublished ? "Republish" : "Publish"}</span>
                        </DropdownMenuItem>
                      )}
                      {isPublished && (
                        <DropdownMenuItem
                          disabled={isUnpublishing}
                          onClick={() => void handleUnpublish()}
                        >
                          <EyeOff className="text-muted-foreground" />
                          <span>{isUnpublishing ? "Pausing..." : "Unpublish"}</span>
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <ThemeToggle />
              </div>
            </div>
          </header>

          {/* Tier 2: Swiss Modern Form Header & Controls */}
          <section className="border-b border-border/60 bg-background">
            <div className="mx-auto flex w-full max-w-384 flex-col gap-4 px-4 py-4 sm:gap-5 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-10 lg:py-6">
              {/* Left: Double-click editable Title & Description */}
              <div className="min-w-0 flex-1 max-w-3xl">
                <InlineEditableText
                  as="h1"
                  value={formName}
                  maxLength={FORM_NAME_MAX_LENGTH}
                  showCharCount
                  onSave={saveFormName}
                  title="Double-click to rename"
                  ariaLabel="Form name"
                  displayClassName="inline-block max-w-full cursor-text truncate border-b border-border/50 pb-1 text-2xl font-bold tracking-[-0.03em] text-foreground transition-colors hover:border-foreground/35 hover:text-foreground/85 sm:text-3xl"
                  inputClassName="w-full border-b-2 border-primary bg-transparent pb-1 text-2xl font-bold tracking-[-0.03em] text-foreground outline-none sm:text-3xl"
                />

                <div className="mt-3">
                  <InlineEditableText
                    as="p"
                    value={formDescription}
                    allowEmpty
                    maxLength={FORM_DESCRIPTION_MAX_LENGTH}
                    showCharCount
                    onSave={saveFormDescription}
                    placeholder="Add a short form description..."
                    emptyLabel="Double-click to add a short description..."
                    title="Double-click to edit description"
                    ariaLabel="Form description"
                    displayClassName="inline-block max-w-2xl cursor-text border-b border-border/40 pb-1 text-sm leading-relaxed text-muted-foreground transition-colors hover:border-foreground/35 hover:text-foreground/85"
                    emptyClassName="italic text-muted-foreground/55 hover:text-muted-foreground"
                    inputClassName="w-full max-w-2xl border-b border-primary bg-transparent pb-1 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/50"
                  />
                </div>
              </div>

              {/* Right: Preview & Save ButtonGroup + Access & Rate Limit ButtonGroup */}
              <div className="flex w-full shrink-0 flex-wrap items-center gap-2 lg:w-auto lg:flex-col lg:items-end lg:gap-2.5">
                <ButtonGroup className="[--radius-4xl:var(--radius)]">
                  <PreviewDialogBtn
                    isPreviewing={isPreviewing}
                    onClick={() => setIsPreviewing((current) => !current)}
                  />
                  <SaveFormBtn
                    hasUnsavedChanges={hasUnsavedChanges}
                    isSaving={isSaving}
                    onSave={handleSave}
                  />
                </ButtonGroup>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  {isPublished ? (
                    <ExpiryControl
                      formId={String(form.id)}
                      expiresAt={expiresAt}
                      onExpiryUpdated={(nextExpiresAt) => {
                        const wasLive = isLive;
                        const nowLive = !isFormExpired(nextExpiresAt);
                        if (!wasLive && nowLive) {
                          setPublishedCount((count) => count + 1);
                        }
                        setExpiresAt(nextExpiresAt);
                      }}
                    />
                  ) : null}

                  <ButtonGroup className="[--radius-4xl:var(--radius)]">
                    <ResponsePolicyControl
                      formId={String(form.id)}
                      initialPolicy={responsePolicy}
                      onPolicyChange={setResponsePolicy}
                    />
                    <RateLimitControl
                      formId={String(form.id)}
                      initialRateLimit={form.rateLimitPerHour}
                      lockedByIpPolicy={responsePolicy === "ONE_PER_IP"}
                    />
                  </ButtonGroup>
                </div>
              </div>
            </div>
          </section>

          <div className="builder-workspace relative flex w-full flex-1 flex-col p-2.5 sm:p-5 lg:px-8 lg:py-5">
            {isPreviewing ? (
              <FormPreview
                form={{ name: formName, description: formDescription }}
                elements={elements}
                onBack={() => setIsPreviewing(false)}
              />
            ) : (
              <>
                <Designer
                  formName={formName}
                  elements={elements}
                  onElementsChange={setElements}
                />
                <DragOverlayWrapper />
              </>
            )}
          </div>
        </main>
      </DragDropProvider>
    </>
  );
};

export default FormBuilder;
