"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Globe, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { publishForm } from "@/actions/form";

import { getPublishedFormLimitMessage } from "@/lib/form-limits";

import type { FormElementInstance } from "@/components/builder/FormElements";
import { toast } from "@/components/ui/toast";
import { useCopyPublicLink } from "@/hooks/use-copy-public-link";

export function PublishConfirmDialog({
  open,
  onOpenChange,
  formId,
  elements,
  isRepublish = false,
  publishBlocked = false,
  onPublished,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formId: string;
  elements: FormElementInstance[];
  isRepublish?: boolean;
  publishBlocked?: boolean;
  onPublished?: (publicURL: string) => void;
}) {
  const [isPublishing, setIsPublishing] = useState(false);
  const hasElements = elements.length > 0;

  const publish = async () => {
    if (isPublishing || !hasElements) return;
    if (publishBlocked && !isRepublish) {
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
      const shareURL = await publishForm(formId, JSON.stringify(elements));
      const publicURL = `${window.location.origin}/f/${shareURL}`;
      onOpenChange(false);
      onPublished?.(publicURL);
      toast.add({
        title: "Form published",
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
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{isRepublish ? "Republish this form?" : "Publish this form?"}</AlertDialogTitle>
          <AlertDialogDescription>
            {isRepublish
              ? "Your latest saved or draft changes will go live at the public link immediately."
              : "Anyone with the public link will be able to open this form and submit a response."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => void publish()} disabled={isPublishing}>
            {isPublishing ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Publishing...
              </>
            ) : (
              isRepublish ? "Republish form" : "Publish form"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function PublishFormBtn({
  elements,
  isRepublish = false,
  publishBlocked = false,
  onClick,
}: {
  elements: FormElementInstance[];
  isRepublish?: boolean;
  publishBlocked?: boolean;
  onClick: () => void;
}) {
  const hasElements = elements.length > 0;
  const isLimitBlocked = publishBlocked && !isRepublish;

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
