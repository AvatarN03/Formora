"use client";

import { GripVertical, Plus } from "lucide-react";
import { useDraggable } from "@dnd-kit/react";

import {
  ELEMENT_DESCRIPTIONS,
  type FormElement,
} from "@/components/builder/FormElements";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { cn } from "@/lib/utils";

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
      className={cn(
        "group relative h-full w-full min-w-0",
        isDragging && "pointer-events-none opacity-40",
      )}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              aria-label={`Add ${label} to canvas — ${ELEMENT_DESCRIPTIONS[formElement.type]}`}
              onClick={onAdd}
              className={cn(
                "flex h-full w-full min-w-0 cursor-pointer flex-col gap-2 rounded-lg border border-border/60 bg-background/70 p-2.5 text-left transition-all",
                "hover:border-primary/50 hover:bg-primary/4 hover:shadow-xs",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                "active:scale-[0.98]",
              )}
            />
          }
        >
          <div className="flex w-full items-center justify-between gap-1 pr-6">
            {/* Icon badge — swaps to a plus on hover as the add affordance */}
            <div className="relative flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <Icon className="size-3.5 transition-opacity group-hover:opacity-0" />
              <Plus className="absolute size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          </div>

          {/* Label */}
          <div className="min-w-0 whitespace-normal wrap-break-word text-[11px] font-semibold leading-tight text-foreground transition-colors group-hover:text-primary">
            {label}
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-center">
          {ELEMENT_DESCRIPTIONS[formElement.type]}
        </TooltipContent>
      </Tooltip>

      {/* Drag handle — sibling button so interactive elements are never nested */}
      <button
        ref={gripRef}
        type="button"
        tabIndex={-1}
        aria-label={`Drag handle for ${label}`}
        title="Drag to place precisely on canvas"
        className={cn(
          "absolute right-2 top-2.5 cursor-grab touch-none rounded p-1 text-muted-foreground/40 transition-colors",
          "hover:bg-primary/10 hover:text-primary active:cursor-grabbing",
        )}
      >
        <GripVertical className="size-3" />
      </button>
    </div>
  );
}
