"use client";

import { Fragment, useEffect, useState } from "react";

import {
  useDragDropMonitor,
  useDragOperation,
  useDroppable,
} from "@dnd-kit/react";
import { Layers, PanelRight, RotateCcw } from "lucide-react";

import { ClearCanvasDialog } from "./ClearCanvasDialog";
import DesignerDropZone from "./DesignerDropZone";
import { DesignerFieldDropTarget } from "./DesignerFieldDropTarget";
import DesignerSidebar from "./DesignerSidebar";

import {
  ElementCategories,
  FormElements,
} from "@/components/builder/FormElements";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import {
  duplicateDesignerElement,
  insertDesignerElement,
  isValidInsertionIndex,
  moveDesignerElement,
  parseInsertionIndex,
  reorderDesignerElement,
} from "@/lib/designer-dnd";
import { createUniqueId } from "@/lib/form-validation";
import { cn } from "@/lib/utils";

import type { Dispatch, SetStateAction } from "react";
import type {
  ElementsType,
  FormElementInstance,
} from "@/components/builder/FormElements";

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

      const insertionIndex = parseInsertionIndex(targetId);
      if (!isValidInsertionIndex(insertionIndex)) return;

      if (data.isExistingElement && data.elementId) {
        const elementId = data.elementId;
        onElementsChange((currentElements) =>
          reorderDesignerElement(currentElements, elementId, insertionIndex),
        );
        return;
      }

      if (!data.isDesignerElement || !data.type) return;

      const newElement = FormElements[data.type].constuct(createUniqueId());
      onElementsChange((currentElements) =>
        insertDesignerElement(currentElements, newElement, insertionIndex),
      );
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
    onElementsChange((currentElements) =>
      moveDesignerElement(currentElements, index, direction),
    );
  };

  const duplicateElement = (index: number) => {
    const newId = createUniqueId();
    onElementsChange((currentElements) => {
      const { nextElements } = duplicateDesignerElement(
        currentElements,
        index,
        newId,
      );
      return nextElements;
    });
    setSelectedElementId(newId);
  };

  const deleteElement = (elementId: string) => {
    onElementsChange((currentElements) =>
      currentElements.filter(({ id }) => id !== elementId),
    );
    setSelectedElementId((currentId) =>
      currentId === elementId ? undefined : currentId,
    );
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
                    aria-label={
                      dockOpen && !selectedElement
                        ? "Close element palette"
                        : "Open element palette"
                    }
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
                {dockOpen && !selectedElement
                  ? "Hide element palette"
                  : "Open element palette"}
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
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0",
          )}
        />

        <div className="flex flex-col lg:min-h-170 lg:flex-row">
          {/* Main Canvas Area */}
          <div
            ref={canvasRef}
            onClick={() => setSelectedElementId(undefined)}
            className={cn(
              "relative flex min-w-0 flex-1 flex-col bg-card p-2.5 transition-all duration-300 ease-out sm:p-4 lg:px-5 lg:py-4",
              isDragging && "bg-primary/2 ring-2 ring-inset ring-primary/25",
            )}
          >
            {/* Subtle warm accent along the top edge of the canvas */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px bg-linear-to-r from-transparent via-primary/60 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              <div className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-primary/5 to-transparent" />
            </div>

            {/* Canvas Drop Area */}
            <div
              className={cn(
                "flex w-full flex-1 flex-col",
                isDragging ? "gap-2" : "gap-0",
              )}
            >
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
                    (index === draggedElementIndex ||
                      index === draggedElementIndex + 1);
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
                        onDuplicate={() => duplicateElement(index)}
                        onDelete={() => deleteElement(element.id)}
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

export default Designer;
