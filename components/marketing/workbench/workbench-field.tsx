"use client";

import { FIELD_TYPE_LABELS, FormFieldItem } from "./types";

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
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 lg:min-h-[520px]">
      {/* Left Column: Field Selector & Inspector */}
      <div className="min-w-0 lg:col-span-5 border-b lg:border-b-0 lg:border-r border-border/60 bg-muted/15 p-4 sm:p-5 space-y-5">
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
                  {String(idx + 1).padStart(2, "0")} · {FIELD_TYPE_LABELS[f.type]}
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

              <div className="pt-3 border-t border-border/50">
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
              </div>

              <div className="pt-4 border-t border-border/50">
                <p className="text-[11px] font-mono text-muted-foreground mb-1">
                  QUESTION TYPE
                </p>
                <p className="text-xs text-foreground">
                  {FIELD_TYPE_LABELS[activeField.type]}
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

      {/* Right Column: Plain-language form summary */}
      <div className="min-w-0 lg:col-span-7 p-4 sm:p-6 bg-card/50 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-border/40 text-[11px] text-muted-foreground">
          <span className="font-mono font-semibold uppercase tracking-wider text-foreground">
            Form Summary
          </span>
          <span className="font-mono">
            {fields.length} {fields.length === 1 ? "question" : "questions"}
          </span>
        </div>

        <div className="space-y-3">
          {fields.map((field, idx) => (
            <div
              key={field.id}
              className="rounded-xl border border-border/50 bg-background/60 p-3.5"
            >
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-mono text-[11px] text-muted-foreground">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="text-xs font-medium text-foreground">
                  {field.label}
                </span>
                {field.required && (
                  <span className="font-mono text-[10px] uppercase tracking-wider text-primary">
                    Required
                  </span>
                )}
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 pl-6 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <span>{FIELD_TYPE_LABELS[field.type]}</span>
                {field.placeholder &&
                  field.type !== "choice" &&
                  field.type !== "rating" && (
                    <span className="normal-case tracking-normal">
                      Placeholder: {field.placeholder}
                    </span>
                  )}
              </div>

              {field.options && (
                <div className="mt-2 flex flex-wrap gap-1.5 pl-6">
                  {field.options.map((opt) => (
                    <span
                      key={opt}
                      className="rounded-md border border-border/60 bg-card px-2 py-0.5 text-[10px] text-muted-foreground"
                    >
                      {opt}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
