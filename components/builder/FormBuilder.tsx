"use client";

import { useCallback, useEffect, useState } from "react";
import type { Form } from "@prisma/client";
import { EyeOff } from "lucide-react";
import { DragDropProvider } from "@dnd-kit/react";

import PreviewDialogBtn from "@/components/builder/PreviewDialogBtn";
import PublishFormBtn, { PublishedFormDialog } from "@/components/builder/PublishFormBtn";
import SaveFormBtn from "@/components/builder/SaveFormBtn";
import ResponsePolicyControl from "@/components/builder/ResponsePolicyControl";
import RateLimitControl from "@/components/builder/RateLimitControl";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ThemeLogo } from "@/components/custom/theme-logo";
import { ThemeToggle } from "@/components/custom/theme-toggle";
import {
  saveFormContent,
  unpublishForm,
  updateFormDescription,
  updateFormName,
} from "@/actions/form";
import Designer from "@/components/builder/Designer";
import DragOverlayWrapper from "@/components/builder/DragOverlayWrapper";
import {
  FormElements,
  type FormElementInstance,
} from "@/components/builder/FormElements";
import FormPreview from "@/components/builder/FormPreview";
import {
  UnsavedChangesDialog,
  useUnsavedChangesGuard,
} from "@/components/builder/UnsavedChangesGuard";
import { cn } from "cn";
import { toast } from "@/components/ui/toast";
import { FORM_DESCRIPTION_MAX_LENGTH } from "@/schemas/form";

function readFormElements(content: string): FormElementInstance[] {
  const parsed: unknown = JSON.parse(content);

  if (!Array.isArray(parsed)) {
    throw new Error("Saved form content must be an array");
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
}

const FormBuilder = ({ form }: { form: Form }) => {
  const [formName, setFormName] = useState(form.name);
  const [draftName, setDraftName] = useState(form.name);
  const [isEditingName, setIsEditingName] = useState(false);
  const [isSavingName, setIsSavingName] = useState(false);
  const [formDescription, setFormDescription] = useState(form.description);
  const [draftDescription, setDraftDescription] = useState(form.description);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [isSavingDescription, setIsSavingDescription] = useState(false);
  const [isUnpublishing, setIsUnpublishing] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isPublished, setIsPublished] = useState(form.published);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);

  // Track "saved snapshot" to detect unsaved changes
  const [savedContent, setSavedContent] = useState(form.content);
  const [publishedContent, setPublishedContent] = useState(
    form.publishedContent ?? form.content,
  );
  const [elements, setElements] = useState<FormElementInstance[]>(() =>
    readFormElements(form.content),
  );

  const currentContent = JSON.stringify(elements);
  const hasUnsavedChanges = currentContent !== savedContent;
  const hasUnpublishedChanges = isPublished && currentContent !== publishedContent;

  /* ── Save helper (also used by unsaved-changes guard) ── */
  const handleSave = useCallback(async () => {
    await saveFormContent(String(form.id), currentContent);
    setSavedContent(currentContent);
  }, [form.id, currentContent]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!hasUnsavedChanges) return;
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
  }, [hasUnsavedChanges, handleSave]);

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

  const saveFormName = async () => {
    if (isSavingName) return;
    const nextName = draftName.trim();
    if (!nextName || nextName === formName) {
      setDraftName(formName);
      setIsEditingName(false);
      return;
    }

    setIsSavingName(true);
    try {
      const savedName = await updateFormName(String(form.id), nextName);
      setFormName(savedName);
      setDraftName(savedName);
      setIsEditingName(false);
    } catch (error) {
      toast.add({
        title: "Unable to rename form",
        description: error instanceof Error ? error.message : "Please try again.",
        type: "error",
      });
    } finally {
      setIsSavingName(false);
    }
  };

  const saveFormDescription = async () => {
    if (isSavingDescription) return;
    const nextDescription = draftDescription.trim();
    if (nextDescription === formDescription.trim()) {
      setDraftDescription(formDescription);
      setIsEditingDescription(false);
      return;
    }

    setIsSavingDescription(true);
    try {
      const saved = await updateFormDescription(String(form.id), nextDescription);
      setFormDescription(saved);
      setDraftDescription(saved);
      setIsEditingDescription(false);
      toast.add({
        title: "Description updated",
        type: "success",
      });
    } catch (error) {
      toast.add({
        title: "Unable to update description",
        description: error instanceof Error ? error.message : "Please try again.",
        type: "error",
      });
    } finally {
      setIsSavingDescription(false);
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

      <PublishedFormDialog
        publicUrl={publishedUrl}
        onClose={() => setPublishedUrl(null)}
      />

      <DragDropProvider>
        <main className="flex min-h-screen flex-col bg-background text-foreground">
          {/* Tier 1: Minimal Top Chrome */}
          <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
            <div className="mx-auto flex w-full max-w-[96rem] items-center justify-between gap-4 px-5 py-2.5 sm:px-6 lg:px-10">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        onClick={() => checkAndNavigate("/console")}
                        className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 text-foreground transition-colors hover:bg-muted"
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

              <div className="flex items-center gap-2.5">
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
                )}

                <div className="h-4 w-px bg-border/60" />
                <ThemeToggle />
              </div>
            </div>
          </header>

          {/* Tier 2: Swiss Modern Form Header & Controls */}
          <section className="border-b border-border/60 bg-background">
            <div className="mx-auto flex w-full max-w-[96rem] flex-col gap-5 px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-10 lg:py-6">
              {/* Left: Double-click editable Title & Description */}
              <div className="min-w-0 flex-1 max-w-3xl">
                {isEditingName ? (
                  <input
                    autoFocus
                    value={draftName}
                    onChange={(event) => setDraftName(event.target.value)}
                    onBlur={() => void saveFormName()}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        void saveFormName();
                      }
                      if (event.key === "Escape") {
                        setDraftName(formName);
                        setIsEditingName(false);
                      }
                    }}
                    disabled={isSavingName}
                    className="w-full border-b-2 border-primary bg-transparent pb-1 text-2xl font-bold tracking-[-0.03em] text-foreground outline-none sm:text-3xl"
                    aria-label="Form name"
                  />
                ) : (
                  <div>
                    <h1
                      onDoubleClick={() => {
                        setDraftName(formName);
                        setIsEditingName(true);
                      }}
                      title="Double-click to rename"
                      className="inline-block max-w-full cursor-text truncate border-b border-border/50 pb-1 text-2xl font-bold tracking-[-0.03em] text-foreground transition-colors hover:border-foreground/35 hover:text-foreground/85 sm:text-3xl"
                    >
                      {formName}
                    </h1>
                  </div>
                )}

                <div className="mt-3">
                  {isEditingDescription ? (
                    <div className="flex items-center gap-3">
                      <input
                        autoFocus
                        maxLength={FORM_DESCRIPTION_MAX_LENGTH}
                        value={draftDescription}
                        onChange={(event) => setDraftDescription(event.target.value)}
                        onBlur={() => void saveFormDescription()}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            void saveFormDescription();
                          }
                          if (event.key === "Escape") {
                            setDraftDescription(formDescription);
                            setIsEditingDescription(false);
                          }
                        }}
                        disabled={isSavingDescription}
                        placeholder="Add a short form description..."
                        className="w-full max-w-2xl border-b border-primary bg-transparent pb-1 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/50"
                        aria-label="Form description"
                      />
                      <span
                        className={cn(
                          "shrink-0 font-mono text-[10px] tabular-nums",
                          draftDescription.length >= FORM_DESCRIPTION_MAX_LENGTH - 10
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-muted-foreground",
                        )}
                      >
                        {draftDescription.length}/{FORM_DESCRIPTION_MAX_LENGTH}
                      </span>
                    </div>
                  ) : (
                    <p
                      onDoubleClick={() => {
                        setDraftDescription(formDescription);
                        setIsEditingDescription(true);
                      }}
                      title="Double-click to edit description"
                      className={cn(
                        "inline-block max-w-2xl cursor-text border-b border-border/40 pb-1 text-sm leading-relaxed transition-colors hover:border-foreground/35",
                        formDescription
                          ? "text-muted-foreground hover:text-foreground/85"
                          : "italic text-muted-foreground/55 hover:text-muted-foreground",
                      )}
                    >
                      {formDescription || "Double-click to add a short description..."}
                    </p>
                  )}
                </div>
              </div>

              {/* Right: Preview & Save ButtonGroup on top, Access & Rate Limit ButtonGroup below */}
              <div className="flex w-full shrink-0 flex-col items-start gap-2.5 lg:w-auto lg:items-end">
                <ButtonGroup>
                  <PreviewDialogBtn
                    isPreviewing={isPreviewing}
                    onClick={() => setIsPreviewing((current) => !current)}
                  />
                  <SaveFormBtn
                    formId={String(form.id)}
                    elements={elements}
                    hasUnsavedChanges={hasUnsavedChanges}
                    onSaved={() => {
                      setSavedContent(currentContent);
                    }}
                  />
                </ButtonGroup>

                <ButtonGroup className="w-full sm:w-auto">
                  <ResponsePolicyControl
                    formId={String(form.id)}
                    initialPolicy={form.responsePolicy ?? "ONE_PER_BROWSER"}
                  />
                  <RateLimitControl
                    formId={String(form.id)}
                    initialRateLimit={form.rateLimitPerHour}
                  />
                </ButtonGroup>
              </div>
            </div>
          </section>

          <div className="builder-workspace relative flex w-full flex-1 p-4 sm:p-6 lg:p-8">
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
