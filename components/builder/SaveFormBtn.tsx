"use client";

import { useState } from "react";
import { Check, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveFormContent } from "@/actions/form";
import type { FormElementInstance } from "@/components/builder/FormElements";
import { toast } from "@/components/ui/toast";
import { cn } from "cn";

export default function SaveFormBtn({
  formId,
  elements,
  hasUnsavedChanges = true,
  onSaved,
}: {
  formId: string;
  elements: FormElementInstance[];
  hasUnsavedChanges?: boolean;
  onSaved?: () => void;
}) {
  const [isSaving, setIsSaving] = useState(false);

  const save = async () => {
    if (!hasUnsavedChanges || isSaving) return;
    setIsSaving(true);
    try {
      await saveFormContent(formId, JSON.stringify(elements));
      onSaved?.();
      toast.add({
        title: "Form saved",
        description: "Your form structure is up to date.",
        type: "success",
      });
    } catch {
      toast.add({
        title: "Unable to save form",
        description: "Please try again.",
        type: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={cn(
        "h-8 gap-1.5 rounded-lg px-3 text-xs font-medium shadow-2xs transition-colors",
        hasUnsavedChanges
          ? "border-border bg-card text-foreground hover:bg-muted hover:text-foreground"
          : "border-border/60 bg-muted/30 text-muted-foreground",
      )}
      onClick={save}
      disabled={isSaving || !hasUnsavedChanges}
      title={hasUnsavedChanges ? "Save changes (Ctrl/Cmd + S)" : "All changes saved"}
    >
      {isSaving ? (
        <>
          <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
          <span>Saving...</span>
        </>
      ) : hasUnsavedChanges ? (
        <>
          <Save className="size-3.5 text-primary" />
          <span>Save</span>
        </>
      ) : (
        <>
          <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Saved</span>
        </>
      )}
    </Button>
  );
}
