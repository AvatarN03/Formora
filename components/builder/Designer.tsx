"use client";

import {
  useDragDropMonitor,
  useDragOperation,
  useDraggable,
  useDroppable,
} from "@dnd-kit/react";
import {
  Fragment,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  useEffect,
  useState,
} from "react";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  GripVertical,
  Layers,
  PanelRight,
  RotateCcw,
  Trash2,
} from "lucide-react";

import { createUniqueId } from "@/lib/form-validation";
import {
  ElementCategories,
  FormElements,
  type ElementsType,
  type FormElementInstance,
} from "@/components/builder/FormElements";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import DesignerDropZone from "./DesignerDropZone";
import DesignerSidebar from "./DesignerSidebar";
import { ClearCanvasDialog } from "./ClearCanvasDialog";
import { cn } from "@/lib/utils";

interface DesignerProps {
  formName: string;
  elements: FormElementInstance[];
  onElementsChange: Dispatch<SetStateAction<FormElementInstance[]>>;
}

const Designer = ({ formName, elements, onElementsChange }: DesignerProps) => {
  const { ref: canvasRef } = useDroppable({ id: "designer-canvas" });
  const { source } = useDragOperation<{
    type?: ElementsType;
    isDesignerElement?: boolean;
    isExistingElement?: boolean;
    elementId?: string;
  }>();
  const [selectedElementId, setSelectedElementId] = useState<string>();
  const [dockOpen, setDockOpen] = useState(false);

  useEffect(() => {
    if (!dockOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        setDockOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dockOpen]);

  useDragDropMonitor<{
    type?: ElementsType;
    isDesignerElement?: boolean;
    isExistingElement?: boolean;
    elementId?: string;
  }>({
    onDragEnd(event) {
      if (event.canceled) return;

      const targetId = event.operation.target?.id;
      const data = event.operation.source?.data;
      if (typeof targetId !== "string" || !data) return;

      const insertionIndex = targetId.startsWith("designer-drop-")
        ? Number(targetId.replace("designer-drop-", ""))
        : targetId.startsWith("designer-field-")
          ? Number(targetId.replace("designer-field-", ""))
          : targetId === "designer-canvas"
            ? undefined
            : Number.NaN;

      if (data.isExistingElement && data.elementId) {
        if (
          insertionIndex !== undefined &&
          (!Number.isInteger(insertionIndex) || insertionIndex < 0)
        ) return;

        onElementsChange((currentElements) => {
          const sourceIndex = currentElements.findIndex(
            ({ id }) => id === data.elementId,
          );
          if (
            sourceIndex < 0 ||
            (insertionIndex !== undefined && insertionIndex === sourceIndex)
          ) return currentElements;

          const nextElements = [...currentElements];
          const [movedElement] = nextElements.splice(sourceIndex, 1);
          if (!movedElement) return currentElements;

          const targetIndex = Math.min(
            insertionIndex ?? currentElements.length,
            nextElements.length,
          );
          const adjustedIndex =
            insertionIndex !== undefined && sourceIndex < insertionIndex
              ? targetIndex - 1
              : targetIndex;
          nextElements.splice(adjustedIndex, 0, movedElement);
          return nextElements;
        });
        return;
      }

      if (!data.isDesignerElement || !data.type) return;

      const elementType = data.type;
      if (
        insertionIndex !== undefined &&
        (!Number.isInteger(insertionIndex) || insertionIndex < 0)
      ) return;

      const newElement = FormElements[elementType].constuct(createUniqueId());
      onElementsChange((currentElements) => {
        const nextElements = [...currentElements];
        nextElements.splice(
          Math.min(insertionIndex ?? nextElements.length, nextElements.length),
          0,
          newElement,
        );
        return nextElements;
      });
      setSelectedElementId(newElement.id);
      setDockOpen(true);
    },
  });

  /** Add element to end of canvas (from sidebar click) */
  const appendElement = (type: ElementsType) => {
    const newElement = FormElements[type].constuct(createUniqueId());
    onElementsChange((prev) => [...prev, newElement]);
    setSelectedElementId(newElement.id);
    if (window.innerWidth < 1024) {
      setDockOpen(false);
    }
  };

  /** Reorder element up/down (touch and keyboard friendly) */
  const moveElement = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    onElementsChange((currentElements) => {
      if (targetIndex < 0 || targetIndex >= currentElements.length) {
        return currentElements;
      }
      const next = [...currentElements];
      const [moved] = next.splice(index, 1);
      if (!moved) return currentElements;
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const activeType =
    source?.data.isDesignerElement || source?.data.isExistingElement
      ? source.data.type
      : undefined;
  const activeElement = activeType ? FormElements[activeType] : undefined;
  const isExistingDrag = Boolean(source?.data.isExistingElement);
  const draggedElementIndex = isExistingDrag
    ? elements.findIndex(({ id }) => id === source?.data.elementId)
    : -1;
  const dropActionLabel = isExistingDrag ? "Move here" : "Drop here";
  const selectedInstance = elements.find(({ id }) => id === selectedElementId);
  const selectedElement = selectedInstance
    ? FormElements[selectedInstance.type]
    : undefined;
  const isDragging = Boolean(activeElement);

  return (
    <div className="mx-auto flex w-full max-w-384 flex-col">
      <p id="designer-drag-instructions" className="sr-only">
        Element palette and form canvas. Add, reorder, and configure form fields.
      </p>

      {/* Canvas toolbar — outside the workbench container on both mobile and desktop */}
      <div className="mb-2.5 flex w-full items-center justify-between gap-3 px-0.5 sm:mb-3 sm:px-1">
        <div className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground">
            Form Canvas
          </span>
          <span className="hidden rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary lg:inline-flex">
            {elements.length} {elements.length === 1 ? "field" : "fields"}
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {elements.length > 0 ? (
            <ClearCanvasDialog
              formName={formName}
              onConfirm={() => {
                onElementsChange([]);
                setSelectedElementId(undefined);
              }}
            >
              <button
                type="button"
                className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-destructive"
              >
                <RotateCcw className="size-3" />
                <span>Reset</span>
              </button>
            </ClearCanvasDialog>
          ) : null}

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    onClick={() => {
                      if (dockOpen && !selectedElement) {
                        setDockOpen(false);
                      } else {
                        setSelectedElementId(undefined);
                        setDockOpen(true);
                      }
                    }}
                    aria-label={dockOpen && !selectedElement ? "Close element palette" : "Open element palette"}
                    aria-expanded={dockOpen && !selectedElement}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-primary bg-primary px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-[0.98] sm:gap-2 sm:px-3 sm:text-[11px]",
                      dockOpen && !selectedElement && "ring-2 ring-primary/30",
                    )}
                  />
                }
              >
                <PanelRight className="size-3.5" />
                <span>Elements</span>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {dockOpen && !selectedElement ? "Hide element palette" : "Open element palette"}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      <div className="flex w-full flex-col overflow-clip rounded-lg border border-border/80 bg-card/95 shadow-sm ring-1 ring-primary/10">
        {/* Mobile Drawer Backdrop */}
        <div
          aria-hidden={!dockOpen}
          onClick={() => setDockOpen(false)}
          className={cn(
            "fixed inset-0 z-40 bg-background/70 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden",
            dockOpen
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none",
          )}
        />

      <div className="flex flex-col lg:flex-row lg:min-h-[680px]">
      {/* Main Canvas Area */}
      <div
        ref={canvasRef}
        onClick={() => setSelectedElementId(undefined)}
        className={cn(
          "relative flex min-w-0 flex-1 flex-col bg-card p-2.5 transition-all duration-300 ease-out sm:p-4 lg:px-5 lg:py-4",
          isDragging && "bg-primary/[0.02] ring-2 ring-inset ring-primary/25",
        )}
      >
        {/* Subtle warm accent along the top edge of the canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-primary/5 to-transparent" />
        </div>

          {/* Canvas Drop Area */}
          <div className={cn("flex w-full flex-1 flex-col", isDragging ? "gap-2" : "gap-0")}>
            <DesignerDropZone
              id="designer-drop-0"
              formElement={activeElement}
              isDragging={isDragging}
              isTop
              disabled={draggedElementIndex === 0}
              actionLabel={dropActionLabel}
            />

            {elements.length > 0 ? (
              elements.map((element, index) => {
                const DesignerComponent =
                  FormElements[element.type].designerComponent;
                const isNoOpTarget =
                  draggedElementIndex !== -1 &&
                  (index === draggedElementIndex || index === draggedElementIndex + 1);
                return (
                  <Fragment key={element.id}>
                    <DesignerFieldDropTarget
                      id={`designer-field-${index}`}
                      elementId={element.id}
                      elementType={element.type}
                      isSelected={selectedElementId === element.id}
                      disableDropTarget={isNoOpTarget}
                      canMoveUp={index > 0}
                      canMoveDown={index < elements.length - 1}
                      onMoveUp={() => moveElement(index, "up")}
                      onMoveDown={() => moveElement(index, "down")}
                      onClick={() => {
                        setSelectedElementId(element.id);
                        setDockOpen(true);
                      }}
                      onDuplicate={() => {
                        const duplicateElement: FormElementInstance = {
                          ...element,
                          id: createUniqueId(),
                          extraAttributes: element.extraAttributes
                            ? structuredClone(element.extraAttributes)
                            : undefined,
                        };
                        onElementsChange((currentElements) => {
                          const next = [...currentElements];
                          next.splice(index + 1, 0, duplicateElement);
                          return next;
                        });
                        setSelectedElementId(duplicateElement.id);
                      }}
                      onDelete={() => {
                        onElementsChange((currentElements) =>
                          currentElements.filter(({ id }) => id !== element.id),
                        );
                        setSelectedElementId((currentId) =>
                          currentId === element.id ? undefined : currentId,
                        );
                      }}
                    >
                      <DesignerComponent element={element} />
                    </DesignerFieldDropTarget>
                    <DesignerDropZone
                      id={`designer-drop-${index + 1}`}
                      formElement={activeElement}
                      isDragging={isDragging}
                      isBottom={index === elements.length - 1}
                      disabled={
                        draggedElementIndex !== -1 &&
                        (index + 1 === draggedElementIndex ||
                          index + 1 === draggedElementIndex + 1)
                      }
                      actionLabel={dropActionLabel}
                    />
                  </Fragment>
                );
              })
            ) : !activeElement ? (
              <div className="flex min-h-64 flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-border/80 bg-muted/20 p-8 text-center">
                <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Layers className="size-6" />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-foreground">
                  Canvas is empty
                </h3>
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                  Open the elements panel to add and arrange fields on your form.
                </p>
                {!dockOpen ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElementId(undefined);
                      setDockOpen(true);
                    }}
                    className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-2xs transition-colors hover:bg-primary/90"
                  >
                    <PanelRight className="size-3.5" />
                    <span>Browse elements</span>
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
      </div>

      {/* Right Dock Panel (Desktop & Mobile): Element Palette & Field Properties */}
      <DesignerSidebar
        categories={ElementCategories}
        selectedElement={selectedElement}
        selectedInstance={selectedInstance}
        open={dockOpen}
        onClose={() => {
          setDockOpen(false);
          setSelectedElementId(undefined);
        }}
        onAddElement={appendElement}
        onUpdateElement={(updatedElement) => {
          onElementsChange((currentElements) =>
            currentElements.map((element) =>
              element.id === updatedElement.id ? updatedElement : element,
            ),
          );
        }}
        onBack={() => setSelectedElementId(undefined)}
      />
      </div>
    </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* DesignerFieldDropTarget                                              */
/* ------------------------------------------------------------------ */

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

function DesignerFieldDropTarget({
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

export default Designer;
