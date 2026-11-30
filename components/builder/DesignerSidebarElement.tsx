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
        "group relative flex w-full min-w-0 cursor-pointer flex-col gap-2 rounded-lg border border-border/60 bg-background/70 p-2.5 transition-all",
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
      <div className="flex w-full items-center justify-between gap-1">
        {/* Icon badge — swaps to a plus on hover as the add affordance */}
        <div className="relative flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon className="size-3.5 transition-opacity group-hover:opacity-0" />
          <Plus className="absolute size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
        </div>

        {/* Drag handle */}
        <div
          ref={gripRef}
          role="button"
          tabIndex={-1}
          aria-label={`Drag handle for ${label}`}
          title="Drag to place precisely on canvas"
          className={cn(
            "cursor-grab touch-none rounded p-1 text-muted-foreground/40 transition-colors",
            "hover:bg-primary/10 hover:text-primary active:cursor-grabbing",
          )}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <GripVertical className="size-3" />
        </div>
      </div>

      {/* Label */}
      <div className="min-w-0 whitespace-normal break-words text-[11px] font-semibold leading-tight text-foreground transition-colors group-hover:text-primary">
        {label}
      </div>
    </div>
  );
}
