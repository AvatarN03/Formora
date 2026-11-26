"use client";

import { useState } from "react";

import { Check, Copy } from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { FormFieldItem } from "./types";

interface WorkbenchFieldProps {
  fields: FormFieldItem[];
  activeFieldId: string;
  activeField: FormFieldItem | undefined;
  onSelectField: (id: string) => void;
  onUpdateLabel: (value: string) => void;
  onUpdatePlaceholder: (value: string) => void;
  onToggleRequired: () => void;
}

export function WorkbenchField({
  fields,
  activeFieldId,
  activeField,
  onSelectField,
  onUpdateLabel,
  onUpdatePlaceholder,
  onToggleRequired,
}: WorkbenchFieldProps) {
  const [copied, setCopied] = useState(false);

  const schema = {
    formId: "formora_feedback_v1",
    version: "1.0.0",
    theme: "swiss-editorial-vermillion",
    engine: "react-19-server-actions",
    fields: fields.map((f, i) => ({
      index: i + 1,
      id: f.id,
      type: f.type,
      label: f.label,
      required: f.required,
      ...(f.options ? { options: f.options } : {}),
      ...(f.validation ? { validation: f.validation } : {}),
    })),
  };

  const formattedSchema = JSON.stringify(schema, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedSchema);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[520px]">
      {/* Left Column: Field Selector & Inspector */}
      <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-border/60 bg-muted/15 p-5 space-y-5">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-2.5 font-semibold">
            Select Field
          </p>
          <div className="flex flex-wrap gap-1.5">
            {fields.map((f, idx) => {
              const isSelected = f.id === activeFieldId;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onSelectField(f.id)}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${isSelected
                      ? "border-primary bg-primary text-primary-foreground font-semibold"
                      : "border-border/60 bg-background/60 text-muted-foreground hover:text-foreground hover:border-border"
                    }`}
                >
                  {String(idx + 1).padStart(2, "0")} · {f.type}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-border/40">
          <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-3 font-semibold">
            Field Inspector
          </p>

          {activeField ? (
            <div className="space-y-4 text-xs">
              <div>
                <label className="text-[11px] font-medium text-muted-foreground block mb-1">
                  Question Label
                </label>
                <input
                  type="text"
                  value={activeField.label}
                  onChange={(e) => onUpdateLabel(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-primary focus:outline-2 focus:outline-primary focus:outline-offset-1"
                />
              </div>

              <div>
                <label className="text-[11px] font-medium text-muted-foreground block mb-1">
                  Field Identifier
                </label>
                <input
                  type="text"
                  disabled
                  value={activeField.id}
                  className="w-full rounded-lg border border-border/50 bg-background/50 px-3 py-2 text-xs font-mono text-muted-foreground"
                />
              </div>

              {(activeField.type === "text" || activeField.type === "email") && (
                <div>
                  <label className="text-[11px] font-medium text-muted-foreground block mb-1">
                    Placeholder
                  </label>
                  <input
                    type="text"
                    value={activeField.placeholder ?? ""}
                    onChange={(e) => onUpdatePlaceholder(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-primary focus:outline-2 focus:outline-primary focus:outline-offset-1"
                  />
                </div>
              )}

              <div className="pt-3 border-t border-border/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Required answer</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={activeField.required}
                    aria-label="Toggle required answer"
                    onClick={onToggleRequired}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${activeField.required
                        ? "border-primary bg-primary"
                        : "border-border bg-secondary"
                      }`}
                  >
                    <span
                      className={`inline-block size-3.5 rounded-full bg-card shadow-2xs transition-transform ${activeField.required ? "translate-x-4" : "translate-x-0.5"
                        }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Auto-focus on entry</span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    ENABLED
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-border/50">
                <p className="text-[11px] font-mono text-muted-foreground mb-1">
                  DATA TYPE
                </p>
                <p className="font-mono text-xs uppercase text-foreground">
                  {activeField.type}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Select a field to inspect its properties.
            </p>
          )}
        </div>
      </div>

      {/* Right Column: Live Schema Output */}
      <div className="lg:col-span-7 p-6 bg-card/50 font-mono text-xs text-foreground/80 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-border/40 text-[11px] text-muted-foreground">
          <span className="text-foreground font-semibold">
            {"// Generated Abstract Syntax Schema"}
          </span>
          <div className="flex items-center gap-2.5">
            <span className="text-primary font-mono font-medium">
              FormoraSchemaV1
            </span>
            <Tooltip>
              <TooltipTrigger
                type="button"
                aria-label="Copy JSON schema"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary"
              >
                {copied ? (
                  <Check className="size-3 text-primary" />
                ) : (
                  <Copy className="size-3" />
                )}
                <span>{copied ? "Copied" : "Copy"}</span>
              </TooltipTrigger>
              <TooltipContent>Copy JSON schema</TooltipContent>
            </Tooltip>
          </div>
        </div>
        <pre className="text-foreground/90 leading-relaxed">{formattedSchema}</pre>
      </div>
    </div>
  );
}
