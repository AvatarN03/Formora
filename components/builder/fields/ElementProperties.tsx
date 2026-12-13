"use client";

import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { FormElementInstance } from "../FormElements";

export function updateAttributes(
  element: FormElementInstance,
  updateElement: (element: FormElementInstance) => void,
  attributes: Record<string, unknown>,
) {
  updateElement({
    ...element,
    extraAttributes: {
      ...element.extraAttributes,
      ...attributes,
    },
  });
}

export function TextProperty({
  element,
  updateElement,
  name,
  label,
  placeholder,
  description,
}: {
  element: FormElementInstance;
  updateElement: (element: FormElementInstance) => void;
  name: string;
  label: string;
  placeholder?: string;
  description?: string;
}) {
  const value = String(element.extraAttributes?.[name] ?? "");

  return (
    <div className="space-y-1.5">
      <Label htmlFor={`${element.id}-${name}`} className="text-xs font-semibold text-foreground">
        {label}
      </Label>
      <Input
        id={`${element.id}-${name}`}
        value={value}
        placeholder={placeholder}
        onChange={(event) =>
          updateAttributes(element, updateElement, { [name]: event.target.value })
        }
        className="h-9 rounded-lg border-border/70 bg-background text-sm shadow-2xs"
      />
      {description ? (
        <p className="text-[11px] text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}

export function NumberProperty({
  element,
  updateElement,
  name,
  label,
  placeholder,
  min,
  max,
}: {
  element: FormElementInstance;
  updateElement: (element: FormElementInstance) => void;
  name: string;
  label: string;
  placeholder?: string;
  min?: number;
  max?: number;
}) {
  const value = String(element.extraAttributes?.[name] ?? "");

  return (
    <div className="space-y-1.5">
      <Label htmlFor={`${element.id}-${name}`} className="text-xs font-semibold text-foreground">
        {label}
      </Label>
      <Input
        id={`${element.id}-${name}`}
        type="number"
        min={min}
        max={max}
        value={value}
        placeholder={placeholder}
        onChange={(event) =>
          updateAttributes(element, updateElement, { [name]: event.target.value })
        }
        className="h-9 rounded-lg border-border/70 bg-background text-sm shadow-2xs"
      />
    </div>
  );
}

export function RequiredProperty({
  element,
  updateElement,
}: {
  element: FormElementInstance;
  updateElement: (element: FormElementInstance) => void;
}) {
  const required = Boolean(element.extraAttributes?.required);

  return (
    <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/20 p-3">
      <div className="space-y-0.5">
        <span className="text-xs font-semibold text-foreground">Required field</span>
        <p className="text-[11px] text-muted-foreground">User cannot submit form without filling this</p>
      </div>
      <Checkbox
        id={`${element.id}-required`}
        checked={required}
        onCheckedChange={(checked) =>
          updateAttributes(element, updateElement, { required: checked === true })
        }
      />
    </div>
  );
}

export function OptionsProperty({
  element,
  updateElement,
  minOptions = 1,
}: {
  element: FormElementInstance;
  updateElement: (element: FormElementInstance) => void;
  minOptions?: number;
}) {
  const rawOptions = element.extraAttributes?.options;
  const options =
    Array.isArray(rawOptions) && rawOptions.every((opt) => typeof opt === "string")
      ? (rawOptions as string[])
      : ["Option 1", "Option 2"];

  const nextKeyIdRef = useRef(options.length);
  const [optionKeys, setOptionKeys] = useState<string[]>(() =>
    options.map((_, idx) => `opt-${idx}`),
  );

  const [newOption, setNewOption] = useState("");
  const trimmedNew = newOption.trim();
  const isDuplicateNew =
    Boolean(trimmedNew) && options.some((opt) => opt.trim() === trimmedNew);

  const trimmedCounts = new Map<string, number>();
  for (const opt of options) {
    const t = opt.trim();
    if (t) trimmedCounts.set(t, (trimmedCounts.get(t) ?? 0) + 1);
  }
  const hasBlankOrDuplicateOption = options.some((opt) => {
    const t = opt.trim();
    return !t || (trimmedCounts.get(t) ?? 0) > 1;
  });

  const addOption = () => {
    if (!trimmedNew || isDuplicateNew) return;
    const nextOptions = [...options, trimmedNew];
    nextKeyIdRef.current += 1;
    setOptionKeys((prev) => [...prev, `opt-new-${nextKeyIdRef.current}`]);
    updateAttributes(element, updateElement, { options: nextOptions });
    setNewOption("");
  };

  const removeOption = (indexToRemove: number) => {
    if (options.length <= minOptions) return;
    const nextOptions = options.filter((_, idx) => idx !== indexToRemove);
    setOptionKeys((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    updateAttributes(element, updateElement, { options: nextOptions });
  };

  const updateOptionText = (indexToUpdate: number, text: string) => {
    const nextOptions = options.map((opt, idx) => (idx === indexToUpdate ? text : opt));
    updateAttributes(element, updateElement, { options: nextOptions });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold text-foreground">Options</Label>
        <span className="text-[11px] text-muted-foreground">
          {options.length} {options.length === 1 ? "option" : "options"}
        </span>
      </div>

      {options.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border/70 bg-muted/20 px-3 py-2 text-[11px] text-muted-foreground">
          {minOptions === 0
            ? "Single checkbox mode — add options below to turn this into a multi-select group."
            : "Add at least one option below."}
        </p>
      ) : (
        <div className="space-y-1.5">
          {options.map((option, index) => {
            const trimmed = option.trim();
            const isInvalid = !trimmed || (trimmedCounts.get(trimmed) ?? 0) > 1;
            return (
              <div key={optionKeys[index] ?? index} className="flex items-center gap-1.5">
                <Input
                  value={option}
                  onChange={(e) => updateOptionText(index, e.target.value)}
                  onBlur={() => {
                    if (option !== trimmed && trimmed) {
                      updateOptionText(index, trimmed);
                    }
                  }}
                  placeholder={`Option ${index + 1}`}
                  aria-invalid={isInvalid || undefined}
                  className="h-8 rounded-lg border-border/70 bg-background text-xs shadow-2xs aria-invalid:border-destructive"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={options.length <= minOptions}
                  onClick={() => removeOption(index)}
                  className="size-8 shrink-0 rounded-lg p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
                  aria-label="Remove option"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          })}
          {hasBlankOrDuplicateOption ? (
            <p className="text-[11px] text-destructive">
              Options must be non-empty and unique before publishing.
            </p>
          ) : null}
        </div>
      )}

      <div className="space-y-1 pt-1">
        <div className="flex items-center gap-1.5">
          <Input
            placeholder="New option name..."
            value={newOption}
            onChange={(e) => setNewOption(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addOption();
              }
            }}
            className="h-8 rounded-lg border-border/70 bg-background text-xs shadow-2xs"
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!trimmedNew || isDuplicateNew}
            onClick={addOption}
            className="h-8 shrink-0 gap-1 rounded-lg border-border/70 px-2.5 text-xs font-medium hover:border-primary hover:text-primary disabled:opacity-40"
          >
            <Plus className="size-3.5" />
            <span>Add</span>
          </Button>
        </div>
        {isDuplicateNew ? (
          <p className="text-[11px] text-destructive">That option already exists.</p>
        ) : null}
      </div>
    </div>
  );
}

export function PropertiesGroup({ children }: { children: React.ReactNode }) {
  return <div className="space-y-4">{children}</div>;
}
