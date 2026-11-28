"use client";

import { cn } from "cn";
import { GripVertical, Plus } from "lucide-react";
import { useDraggable } from "@dnd-kit/react";

import { type FormElement } from "@/components/builder/FormElements";

interface DesignerSidebarElementProps {
  formElement: FormElement;
  onAdd: () => void;
}

export default function DesignerSidebarElement({
  formElement,
  onAdd,
}: DesignerSidebarElementProps) {
  const Icon = formElement.designerBtn.icon;
  const { label } = formElement.designerBtn;

  /**
   * We attach the draggable ref to the grip handle only.
   * The card body handles click-to-add via onAdd.
   */
  const { isDragging, ref: gripRef } = useDraggable({
    id: `designer-${formElement.type}`,
    data: {
      type: formElement.type,
      isDesignerElement: true,
    },
  });

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Add ${label} to canvas`}
      title={`Add ${label}`}
      className={cn(
        "group relative flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-xl border border-border/60 bg-background/70 p-2 transition-all",
        "hover:border-primary/50 hover:bg-primary/[0.04] hover:shadow-xs",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
        "active:scale-[0.98]",
        isDragging && "pointer-events-none opacity-40",
      )}
      onClick={onAdd}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onAdd();
        }
      }}
    >
      {/* Icon badge */}
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
        <Icon className="size-4" />
      </div>

      {/* Label */}
      <div className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground transition-colors group-hover:text-primary">
        {label}
      </div>

      {/* Actions: Add hint + visible Drag handle */}
      <div className="flex shrink-0 items-center gap-0.5">
        <Plus className="size-3.5 text-muted-foreground/60 transition-colors group-hover:text-primary" />
        <div
          ref={gripRef}
          role="button"
          tabIndex={-1}
          aria-label={`Drag handle for ${label}`}
          title="Drag to place precisely on canvas"
          className={cn(
            "cursor-grab touch-none rounded-md p-0.5 text-muted-foreground/50 transition-colors",
            "hover:bg-primary/10 hover:text-primary active:cursor-grabbing",
          )}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <GripVertical className="size-3.5" />
        </div>
      </div>
    </div>
  );
}
