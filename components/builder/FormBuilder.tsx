"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { EyeOff, Globe, MoreVertical } from "lucide-react";
import { DragDropProvider } from "@dnd-kit/react";

import {
  saveFormContent,
  unpublishForm,
  updateFormDescription,
  updateFormName,
} from "@/actions/form";

import Designer from "@/components/builder/Designer";
import DragOverlayWrapper from "@/components/builder/DragOverlayWrapper";
import { InlineEditableText } from "@/components/builder/InlineEditableText";
import PreviewDialogBtn from "@/components/builder/PreviewDialogBtn";
import PublishFormBtn, {
  PublishConfirmDialog,
  PublishedFormDialog,
} from "@/components/builder/PublishFormBtn";
import SaveFormBtn from "@/components/builder/SaveFormBtn";
import ResponsePolicyControl from "@/components/builder/ResponsePolicyControl";
import RateLimitControl from "@/components/builder/RateLimitControl";
import {
  FormElements,
  type FormElementInstance,
} from "@/components/builder/FormElements";
import FormPreview from "@/components/builder/FormPreview";
import {
  UnsavedChangesDialog,
  useUnsavedChangesGuard,
} from "@/components/builder/UnsavedChangesGuard";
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
import { ThemeLogo } from "@/components/custom/theme-logo";
import { ThemeToggle } from "@/components/custom/theme-toggle";

import { FORM_DESCRIPTION_MAX_LENGTH } from "@/schemas/form";
import type { FormResponsePolicy } from "@/lib/submission-security";

import type { Form } from "@prisma/client";

function readFormElements(content: string): FormElementInstance[] {
  try {
    const parsed: unknown = JSON.parse(content);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((element): element is FormElementInstance => {
      if (!element || typeof element !== "object") {
        return false;
      }

      const candidate = element as Record<string, unknown>;
      return (
        typeof candidate.id === "string" &&
        typeof candidate.type === "string" &&
        candidate.type in FormElements
      );
    });
  } catch {
    return [];
  }
}

const FormBuilder = ({ form }: { form: Form }) => {
  const [formName, setFormName] = useState(form.name);
  const [formDescription, setFormDescription] = useState(form.description);
  const [isUnpublishing, setIsUnpublishing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isPublished, setIsPublished] = useState(form.published);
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
    readFormElements(form.content),
  );

  const currentContent = useMemo(() => JSON.stringify(elements), [elements]);
  const hasUnsavedChanges = currentContent !== savedContent;
  const hasUnpublishedChanges = isPublished && currentContent !== publishedContent;

  /* ── Save helper (shared by Save button, Ctrl/Cmd+S, and unsaved-changes guard) ── */
  const handleSave = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await saveFormContent(String(form.id), currentContent);
      setSavedContent(currentContent);
    } finally {
      setIsSaving(false);
    }
  }, [form.id, currentContent, isSaving]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!hasUnsavedChanges || isSaving) return;
        void handleSave()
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
  }, [hasUnsavedChanges, isSaving, handleSave]);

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
      setIsPublished(false);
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
        onPublished={(publicURL) => {
          setSavedContent(currentContent);
          setPublishedContent(currentContent);
          setIsPublished(true);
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
            <div className="mx-auto flex w-full max-w-[96rem] items-center justify-between gap-3 px-4 py-2.5 sm:gap-4 sm:px-6 lg:px-10">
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

                  {(!isPublished || hasUnpublishedChanges) && (
                    <PublishFormBtn
                      elements={elements}
                      isRepublish={isPublished}
                      onClick={() => setPublishDialogOpen(true)}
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
                      {(!isPublished || hasUnpublishedChanges) && (
                        <DropdownMenuItem
                          disabled={elements.length === 0}
                          onClick={() => setPublishDialogOpen(true)}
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

              {/* Right: Preview & Save ButtonGroup on top, Access & Rate Limit ButtonGroup below */}
              <div className="flex w-full shrink-0 flex-col items-start gap-2.5 lg:w-auto lg:items-end">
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

                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:gap-0">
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
