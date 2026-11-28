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
      variant="default"
      size="sm"
      className={cn(
        "h-8 gap-1.5 rounded-r-lg! px-3 text-xs font-semibold shadow-2xs transition-colors",
        hasUnsavedChanges
          ? "bg-primary text-primary-foreground hover:bg-primary/90"
          : "bg-primary/80 text-primary-foreground hover:bg-primary/85 disabled:opacity-75",
      )}
      onClick={save}
      disabled={isSaving || !hasUnsavedChanges}
      title={hasUnsavedChanges ? "Save changes (Ctrl/Cmd + S)" : "All changes saved"}
    >
      {isSaving ? (
        <>
          <Loader2 className="size-3.5 animate-spin" />
          <span>Saving...</span>
        </>
      ) : hasUnsavedChanges ? (
        <>
          <Save className="size-3.5" />
          <span>Save</span>
        </>
      ) : (
        <>
          <Check className="size-3.5" />
          <span>Saved</span>
        </>
      )}
    </Button>
  );
}
