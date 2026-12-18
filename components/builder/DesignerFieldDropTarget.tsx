"use client";

import { useDraggable, useDroppable } from "@dnd-kit/react";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  GripVertical,
  Trash2,
} from "lucide-react";

import { cn } from "@/lib/utils";

import type { ReactNode } from "react";
import type { ElementsType } from "@/components/builder/FormElements";

interface DesignerFieldDropTargetProps {
  id: string;
  elementId: string;
  elementType: ElementsType;
  isSelected: boolean;
  disableDropTarget?: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onClick: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  children: ReactNode;
}

export function DesignerFieldDropTarget({
  id,
  elementId,
  elementType,
  isSelected,
  disableDropTarget = false,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onClick,
  onDuplicate,
  onDelete,
  children,
}: DesignerFieldDropTargetProps) {
  /**
   * We attach `useDraggable` to the grip handle only (via its own ref),
   * so the rest of the card is click-to-select, not drag-to-reorder.
   */
  const { isDragging, ref: gripRef } = useDraggable({
    id: `designer-existing-${elementId}`,
    data: {
      isExistingElement: true,
      elementId,
      type: elementType,
    },
  });
  const { isDropTarget, ref: dropRef } = useDroppable({
    id,
    disabled: disableDropTarget,
  });
  const showDropTarget = !disableDropTarget && isDropTarget;

  return (
    <div
      className={cn(
        "group relative w-full rounded-lg transition-all select-none",
        showDropTarget
          ? "ring-2 ring-primary ring-offset-2 ring-offset-card"
          : isSelected
            ? "ring-2 ring-primary ring-offset-2 ring-offset-card shadow-sm"
            : "hover:ring-1 hover:ring-primary/50",
        isDragging && "opacity-40",
      )}
    >
      {/* Drop-before indicator */}
      {showDropTarget ? (
        <div className="pointer-events-none absolute -top-3 left-0 z-20 flex w-full items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-primary">
          <span className="h-0.5 flex-1 bg-primary/70" />
          <span className="rounded-full bg-primary px-2.5 py-0.5 text-primary-foreground shadow-xs">
            Drop before
          </span>
          <span className="h-0.5 flex-1 bg-primary/70" />
        </div>
      ) : null}

      {/* Action buttons — compact top-right strip on mobile, floating on sm+ */}
      <div className="mb-1 flex items-center justify-end sm:mb-0">
        <div
          className={cn(
            "flex items-center gap-0.5 rounded-lg border border-border/70 bg-card/95 p-0.5 shadow-2xs backdrop-blur-sm transition-opacity",
            "sm:absolute sm:right-2 sm:top-2 sm:z-20",
            isSelected
              ? "sm:opacity-100"
              : "sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100",
          )}
        >
          <button
            type="button"
            title="Move up"
            aria-label="Move field up"
            disabled={!canMoveUp}
            className="cursor-pointer rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
            onClick={(e) => {
              e.stopPropagation();
              onMoveUp();
            }}
          >
            <ChevronUp className="size-3.5" />
          </button>
          <button
            type="button"
            title="Move down"
            aria-label="Move field down"
            disabled={!canMoveDown}
            className="cursor-pointer rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
            onClick={(e) => {
              e.stopPropagation();
              onMoveDown();
            }}
          >
            <ChevronDown className="size-3.5" />
          </button>
          <span className="mx-0.5 h-3.5 w-px bg-border/70" />
          <button
            type="button"
            title="Duplicate"
            aria-label="Duplicate field"
            className="cursor-pointer rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
            onClick={(e) => {
              e.stopPropagation();
              onDuplicate();
            }}
          >
            <Copy className="size-3.5" />
          </button>
          <button
            type="button"
            title="Delete"
            aria-label="Delete field"
            className="cursor-pointer rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Drop-target & click-to-select card surface (preview inputs kept non-interactive) */}
      <div
        ref={dropRef}
        role="button"
        tabIndex={0}
        aria-roledescription="form field"
        aria-label={`${elementType} field — click to edit properties`}
        aria-describedby="designer-drag-instructions"
        className="cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onClick();
          }
        }}
      >
        <div className="pointer-events-none">{children}</div>
      </div>

      {/* Drag grip handle — only this initiates dragging */}
      <button
        ref={gripRef}
        type="button"
        onClick={(e) => e.stopPropagation()}
        title="Drag to reorder"
        aria-label="Drag handle — drag to reorder this field"
        className={cn(
          "absolute left-2 top-1/2 z-20 hidden -translate-y-1/2 cursor-grab touch-none rounded-md p-1 text-muted-foreground/50 transition-all sm:flex",
          isSelected
            ? "opacity-100"
            : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
          "hover:bg-primary/10 hover:text-primary active:cursor-grabbing",
        )}
      >
        <GripVertical className="size-4" />
      </button>
    </div>
  );
}
