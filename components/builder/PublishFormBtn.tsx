"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Globe, Loader2 } from "lucide-react";

import {
  ExpirySelector,
  buildExpiryInput,
  getInitialExpirySelection,
} from "@/components/builder/ExpirySelector";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

import { publishForm } from "@/actions/form";
import { useCopyPublicLink } from "@/hooks/use-copy-public-link";

import { getPublishedFormLimitMessage } from "@/lib/form-limits";

import type { FormElementInstance } from "@/components/builder/FormElements";
import type { FormExpiryPreset } from "@/lib/form-expiry";

function PublishDialogBody({
  formId,
  elements,
  isRepublish,
  isExpired,
  currentExpiresAt,
  publishBlocked,
  onOpenChange,
  onPublished,
}: {
  formId: string;
  elements: FormElementInstance[];
  isRepublish: boolean;
  isExpired: boolean;
  currentExpiresAt: Date | string | null;
  publishBlocked: boolean;
  onOpenChange: (open: boolean) => void;
  onPublished?: (publicURL: string, expiresAt: Date | null) => void;
}) {
  const [isPublishing, setIsPublishing] = useState(false);
  const initialSelection = getInitialExpirySelection(currentExpiresAt, {
    requireFreshChoice: !isRepublish || isExpired,
  });
  const [preset, setPreset] = useState<FormExpiryPreset | null>(
    initialSelection.preset,
  );
  const [customDate, setCustomDate] = useState<Date | undefined>(
    initialSelection.customDate,
  );
  const [customTime, setCustomTime] = useState<string>(
    initialSelection.customTime,
  );

  const hasElements = elements.length > 0;
  const resolution = buildExpiryInput(preset, customDate, customTime);

  const publish = async () => {
    if (isPublishing || !hasElements || !resolution.ok) return;
    if (publishBlocked && (!isRepublish || isExpired)) {
      onOpenChange(false);
      toast.add({
        title: "Live form limit reached",
        description: getPublishedFormLimitMessage(),
        type: "error",
      });
      return;
    }

    setIsPublishing(true);
    try {
      const { shareURL, expiresAt } = await publishForm(
        formId,
        JSON.stringify(elements),
        resolution.input,
      );
      const publicURL = `${window.location.origin}/f/${shareURL}`;
      onOpenChange(false);
      onPublished?.(publicURL, expiresAt);
      toast.add({
        title: isExpired ? "Form republished" : "Form published",
        description: "Your form is live. You can copy or open the public link.",
        type: "success",
      });
    } catch (error) {
      onOpenChange(false);
      toast.add({
        title: "Unable to publish form",
        description:
          error instanceof Error ? error.message : "Please try again.",
        type: "error",
      });
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <>
      <AlertDialogHeader className="border-b border-border px-6 pt-5 pb-4 text-left">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          {isExpired ? "Re-open form" : isRepublish ? "Update live form" : "Go live"}
        </p>
        <AlertDialogTitle className="mt-0.5 text-xl font-bold tracking-[-0.03em] text-foreground">
          {isExpired
            ? "Republish expired form?"
            : isRepublish
              ? "Republish this form?"
              : "Publish this form?"}
        </AlertDialogTitle>
        <AlertDialogDescription className="text-xs leading-relaxed text-muted-foreground">
          {isExpired
            ? "Choose a new expiry schedule to reopen the public link immediately."
            : isRepublish
              ? "Your latest changes and selected expiry schedule will take effect immediately."
              : "Choose when this form should close before making the public link live."}
        </AlertDialogDescription>
      </AlertDialogHeader>

      <ExpirySelector
        preset={preset}
        onPresetChange={setPreset}
        customDate={customDate}
        onCustomDateChange={setCustomDate}
        customTime={customTime}
        onCustomTimeChange={setCustomTime}
      />

      <AlertDialogFooter className="bg-muted/20 px-6 py-4">
        <AlertDialogCancel className="rounded-none" disabled={isPublishing}>
          Cancel
        </AlertDialogCancel>
        <AlertDialogAction
          className="rounded-none"
          onClick={() => void publish()}
          disabled={isPublishing || !resolution.ok}
        >
          {isPublishing ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Publishing...
            </>
          ) : isExpired ? (
            "Republish & reopen"
          ) : isRepublish ? (
            "Republish form"
          ) : (
            "Publish form"
          )}
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
}

export function PublishConfirmDialog({
  open,
  onOpenChange,
  formId,
  elements,
  isRepublish = false,
  isExpired = false,
  currentExpiresAt = null,
  publishBlocked = false,
  onPublished,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formId: string;
  elements: FormElementInstance[];
  isRepublish?: boolean;
  isExpired?: boolean;
  currentExpiresAt?: Date | string | null;
  publishBlocked?: boolean;
  onPublished?: (publicURL: string, expiresAt: Date | null) => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="gap-0 overflow-hidden rounded-none border border-border border-t-4 border-t-primary bg-background p-0 ring-0 sm:max-w-lg">
        {open ? (
          <PublishDialogBody
            formId={formId}
            elements={elements}
            isRepublish={isRepublish}
            isExpired={isExpired}
            currentExpiresAt={currentExpiresAt}
            publishBlocked={publishBlocked}
            onOpenChange={onOpenChange}
            onPublished={onPublished}
          />
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function PublishFormBtn({
  elements,
  isRepublish = false,
  isExpired = false,
  publishBlocked = false,
  onClick,
}: {
  elements: FormElementInstance[];
  isRepublish?: boolean;
  isExpired?: boolean;
  publishBlocked?: boolean;
  onClick: () => void;
}) {
  const hasElements = elements.length > 0;
  const isLimitBlocked = publishBlocked && (!isRepublish || isExpired);

  return (
    <Button
      type="button"
      size="sm"
      className="h-8 gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-2xs hover:bg-primary/90 disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
      onClick={onClick}
      disabled={!hasElements}
      aria-disabled={isLimitBlocked || undefined}
      title={
        !hasElements
          ? "Add at least one element before publishing"
          : isLimitBlocked
            ? getPublishedFormLimitMessage()
            : isExpired
              ? "Republish form with a new expiry"
              : isRepublish
                ? "Republish form"
                : "Publish form"
      }
    >
      <Globe className="size-3.5" />
      <span>{isRepublish ? "Republish" : "Publish"}</span>
    </Button>
  );
}

export function PublishedFormDialog({
  publicUrl,
  onClose,
}: {
  publicUrl: string | null;
  onClose: () => void;
}) {
  const { copiedKey, copyUrl } = useCopyPublicLink();
  const copied = copiedKey === "published-dialog";

  const copyLink = async () => {
    if (!publicUrl) return;
    await copyUrl(publicUrl, {
      key: "published-dialog",
      errorDescription: "Copy the link manually from the dialog.",
      resetDelayMs: 1800,
    });
  };

  return (
    <AlertDialog
      open={Boolean(publicUrl)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-emerald-500/10 text-emerald-500">
            <Check />
          </AlertDialogMedia>
          <AlertDialogTitle>Your form is live</AlertDialogTitle>
          <AlertDialogDescription>
            Share the link below or open the public form to check the visitor
            experience.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs leading-relaxed text-foreground break-all">
          {publicUrl}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel onClick={onClose}>Close</AlertDialogCancel>
          <Button type="button" variant="outline" onClick={copyLink}>
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? "Copied" : "Copy link"}
          </Button>
          <Button
            type="button"
            onClick={() => {
              if (publicUrl) window.open(publicUrl, "_blank", "noopener,noreferrer");
            }}
          >
            <ExternalLink className="size-4" />
            Open form
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
