"use client";

import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  CornerDownRight,
  PanelLeft,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { FieldType, FormFieldItem, PALETTE_ITEMS } from "./types";

interface WorkbenchCanvasProps {
  fields: FormFieldItem[];
  activeFieldId: string;
  onSelectField: (id: string) => void;
  onAddField: (type: FieldType) => void;
  onMoveField: (index: number, direction: "up" | "down") => void;
  onRemoveField: (id: string) => void;
}

interface PaletteSidebarContentProps {
  fieldCount: number;
  onAddField: (type: FieldType) => void;
}

function PaletteSidebarContent({
  fieldCount,
  onAddField,
}: PaletteSidebarContentProps) {
  return (
    <>
      <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-3 font-semibold">
        Field Palette
      </p>
      <div className="space-y-2">
        {PALETTE_ITEMS.map((item) => (
          <button
            key={item.type}
            type="button"
            onClick={() => onAddField(item.type)}
            className="w-full min-w-0 flex items-center justify-between gap-2 rounded-xl border border-border/50 bg-background/60 p-3 text-left transition-all hover:border-border hover:bg-card group cursor-pointer"
          >
            <div className="min-w-0">
              <div className="text-xs font-medium text-foreground group-hover:text-primary transition-colors truncate">
                {item.label}
              </div>
              <div className="text-[10px] text-muted-foreground truncate">
                {item.desc}
              </div>
            </div>
            <Plus className="size-3.5 shrink-0 text-muted-foreground group-hover:text-foreground transition-colors" />
          </button>
        ))}
      </div>

      <div className="mt-6 lg:mt-8 pt-4 border-t border-border/40">
        <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-2 font-semibold">
          Sample Form
        </p>
        <div className="rounded-xl border border-border/40 bg-background/40 p-3 text-[11px] font-mono text-muted-foreground">
          <p className="text-foreground font-medium">Customer Feedback</p>
          <p className="mt-0.5">
            {fieldCount} {fieldCount === 1 ? "question" : "questions"} · demo
            data
          </p>
        </div>
      </div>
    </>
  );
}

export function WorkbenchCanvas({
  fields,
  activeFieldId,
  onSelectField,
  onAddField,
  onMoveField,
  onRemoveField,
}: WorkbenchCanvasProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    if (!paletteOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [paletteOpen]);

  const handleMobileAddField = (type: FieldType) => {
    onAddField(type);
    setPaletteOpen(false);
  };

  return (
    <div className="relative overflow-hidden grid grid-cols-1 lg:grid-cols-12 lg:min-h-[520px]">
      {/* Desktop Left Column: Component Drawer */}
      <aside className="hidden lg:block min-w-0 lg:col-span-4 lg:border-r border-border/60 bg-muted/15 p-5">
        <PaletteSidebarContent
          fieldCount={fields.length}
          onAddField={onAddField}
        />
      </aside>

      {/* Mobile In-Container Sliding Sidebar (scoped inside the Interactive Workbench) */}
      <div
        aria-hidden={!paletteOpen}
        onClick={() => setPaletteOpen(false)}
        className={`lg:hidden absolute inset-0 z-20 bg-background/70 backdrop-blur-[2px] transition-opacity duration-200 ${
          paletteOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      />
      <aside
        aria-label="Workbench palette sidebar"
        aria-hidden={!paletteOpen}
        className={`lg:hidden absolute inset-y-0 left-0 z-30 flex w-72 max-w-[85%] flex-col border-r border-border bg-card shadow-xl transition-transform duration-200 ease-out ${
          paletteOpen
            ? "translate-x-0 pointer-events-auto"
            : "-translate-x-full pointer-events-none"
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-3">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
              Workbench Palette
            </p>
            <p className="text-[11px] text-muted-foreground">
              Tap a field to append it to the canvas.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close field palette sidebar"
            onClick={() => setPaletteOpen(false)}
            tabIndex={paletteOpen ? 0 : -1}
            className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border/60 bg-background text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <PaletteSidebarContent
            fieldCount={fields.length}
            onAddField={handleMobileAddField}
          />
        </div>
      </aside>

      {/* Right Column: Live Reorderable Canvas */}
      <div className="min-w-0 lg:col-span-8 bg-background/40 p-4 sm:p-6 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-2 border-b border-border/40 font-mono text-xs">
            <div className="flex items-center gap-2.5">
              {/* Mobile Sidebar Trigger for Field Palette */}
              <Tooltip>
                <TooltipTrigger
                  type="button"
                  aria-label={paletteOpen ? "Close field palette" : "Open field palette"}
                  aria-expanded={paletteOpen}
                  onClick={() => setPaletteOpen((prev) => !prev)}
                  className={`lg:hidden inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-primary bg-primary text-primary-foreground shadow-sm transition-all duration-150 hover:bg-primary/90 active:scale-95 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${
                    paletteOpen ? "ring-2 ring-primary/40" : ""
                  }`}
                >
                  <PanelLeft className="size-4" />
                </TooltipTrigger>
                <TooltipContent>Field palette</TooltipContent>
              </Tooltip>

              <span className="text-foreground font-semibold uppercase tracking-wider">
                Reorderable Canvas
              </span>
            </div>

            <span className="text-[11px] text-muted-foreground">
              {fields.length} fields total
            </span>
          </div>

          <div className="space-y-3">
            {fields.map((field, idx) => {
              const isActive = field.id === activeFieldId;
              return (
                <div
                  key={field.id}
                  onClick={() => onSelectField(field.id)}
                  className={`rounded-xl border p-4 transition-all cursor-pointer ${
                    isActive
                      ? "border-primary/60 bg-card shadow-sm ring-1 ring-primary/20"
                      : "border-border/50 bg-card/50 hover:border-border/80 hover:bg-card/80"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span className="font-mono text-xs text-muted-foreground pt-0.5 shrink-0">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-foreground flex flex-wrap items-center gap-1.5">
                          <span className="break-words">{field.label}</span>
                          {field.required && (
                            <span className="text-[10px] text-primary">*</span>
                          )}
                        </div>
                        {field.validation && (
                          <div className="mt-1 flex items-center gap-1 text-[10px] font-mono text-muted-foreground">
                            <CornerDownRight className="size-3 shrink-0 text-muted-foreground" />
                            <span>{field.validation}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Reorder & Action controls */}
                    <div className="flex shrink-0 items-center gap-1">
                      <Tooltip>
                        <TooltipTrigger
                          type="button"
                          aria-label="Move field up"
                          onClick={(e) => {
                            e.stopPropagation();
                            onMoveField(idx, "up");
                          }}
                          disabled={idx === 0}
                          className="size-6 flex items-center justify-center rounded border border-border/40 text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 transition-colors"
                        >
                          <ChevronUp className="size-3.5" />
                        </TooltipTrigger>
                        <TooltipContent>Move up</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger
                          type="button"
                          aria-label="Move field down"
                          onClick={(e) => {
                            e.stopPropagation();
                            onMoveField(idx, "down");
                          }}
                          disabled={idx === fields.length - 1}
                          className="size-6 flex items-center justify-center rounded border border-border/40 text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 transition-colors"
                        >
                          <ChevronDown className="size-3.5" />
                        </TooltipTrigger>
                        <TooltipContent>Move down</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger
                          type="button"
                          aria-label="Delete field"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveField(field.id);
                          }}
                          className="size-6 flex items-center justify-center rounded border border-border/40 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors ml-1"
                        >
                          <Trash2 className="size-3" />
                        </TooltipTrigger>
                        <TooltipContent>Delete field</TooltipContent>
                      </Tooltip>
                    </div>
                  </div>

                  {/* Field mock visualization */}
                  <div className="mt-3">
                    {field.type === "choice" ? (
                      <div className="flex flex-wrap gap-2">
                        {field.options?.map((opt, i) => (
                          <span
                            key={i}
                            className="text-[11px] rounded-md border border-border/70 bg-background px-2.5 py-1 text-muted-foreground"
                          >
                            {opt}
                          </span>
                        ))}
                      </div>
                    ) : field.type === "rating" ? (
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4, 5].map((num) => (
                          <span
                            key={num}
                            className="size-6 rounded border border-border/70 bg-background flex items-center justify-center text-[10px] font-mono text-muted-foreground"
                          >
                            {num}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="h-8 rounded-lg border border-border/50 bg-background/60 px-3 py-1.5 text-xs text-muted-foreground/60 flex items-center">
                        {field.placeholder}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
