"use client";

import {
  Check,
  ChevronDown,
  ChevronUp,
  CornerDownRight,
  Plus,
  Trash2,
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

export function WorkbenchCanvas({
  fields,
  activeFieldId,
  onSelectField,
  onAddField,
  onMoveField,
  onRemoveField,
}: WorkbenchCanvasProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[520px]">
      {/* Left Column: Component Drawer */}
      <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-border/60 bg-muted/15 p-5">
        <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-3 font-semibold">
          Field Palette
        </p>
        <div className="space-y-2">
          {PALETTE_ITEMS.map((item) => (
            <button
              key={item.type}
              type="button"
              onClick={() => onAddField(item.type)}
              className="w-full flex items-center justify-between rounded-xl border border-border/50 bg-background/60 p-3 text-left transition-all hover:border-border hover:bg-card group cursor-pointer"
            >
              <div>
                <div className="text-xs font-medium text-foreground group-hover:text-primary transition-colors">
                  {item.label}
                </div>
                <div className="text-[10px] text-muted-foreground">{item.desc}</div>
              </div>
              <Plus className="size-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
            </button>
          ))}
        </div>

        <div className="mt-8 pt-4 border-t border-border/40">
          <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-2 font-semibold">
            Preset Model
          </p>
          <div className="rounded-xl border border-border/40 bg-background/40 p-3 text-[11px] font-mono text-muted-foreground">
            <p className="text-foreground font-medium">Customer Feedback</p>
            <p className="mt-0.5">{fields.length} questions registered</p>
          </div>
        </div>
      </div>

      {/* Right Column: Live Reorderable Canvas */}
      <div className="lg:col-span-8 bg-background/40 p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-border/40 font-mono text-xs">
            <span className="text-foreground font-semibold uppercase tracking-wider">
              Reorderable Canvas
            </span>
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
                  className={`rounded-xl border p-4 transition-all cursor-pointer ${isActive
                      ? "border-primary/60 bg-card shadow-sm ring-1 ring-primary/20"
                      : "border-border/50 bg-card/50 hover:border-border/80 hover:bg-card/80"
                    }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="font-mono text-xs text-muted-foreground pt-0.5">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <div className="text-xs font-medium text-foreground flex items-center gap-2">
                          <span>{field.label}</span>
                          {field.required && (
                            <span className="text-[10px] text-primary">*</span>
                          )}
                        </div>
                        {field.validation && (
                          <div className="mt-1 flex items-center gap-1 text-[10px] font-mono text-muted-foreground">
                            <CornerDownRight className="size-3 text-muted-foreground" />
                            <span>{field.validation}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Reorder & Action controls */}
                    <div className="flex items-center gap-1">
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

        <div className="mt-6 flex items-center justify-between pt-4 border-t border-border/40 text-xs font-mono text-muted-foreground">
          <span>Select a field, then switch to the Field tab to configure</span>
          <span className="text-primary flex items-center gap-1.5">
            <Check className="size-3.5" /> Auto-sync active
          </span>
        </div>
      </div>
    </div>
  );
}
