"use client";

import { useState } from "react";
import { CheckSquare, CircleDot, Hash, Link2, List, Mail, Phone, Star, Tag } from "lucide-react";

import type { FormElementInstance } from "@/components/builder/FormElements";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function readText(
  element: FormElementInstance,
  key: string,
  fallback: string,
) {
  const value = element.extraAttributes?.[key];
  return typeof value === "string" && value.trim() ? value : fallback;
}

export function readOptions(element: FormElementInstance): string[] {
  const value = element.extraAttributes?.options;
  const options = Array.isArray(value)
    ? value
        .filter((option): option is string => typeof option === "string")
        .map((option) => option.trim())
        .filter(Boolean)
    : [];
  return options.length > 0 ? options : ["Option 1", "Option 2"];
}

export function readCheckboxOptions(element: FormElementInstance): string[] {
  const value = element.extraAttributes?.options;
  return Array.isArray(value)
    ? value
        .filter((option): option is string => typeof option === "string")
        .map((option) => option.trim())
        .filter(Boolean)
    : [];
}

export function parseDateValue(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return undefined;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : undefined;
}

export function formatDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

interface FormFieldsRendererProps {
  elements: FormElementInstance[];
  values?: Record<string, unknown>;
  errors?: Record<string, string>;
  onChange?: (elementId: string, value: unknown) => void;
}

/**
 * Shared renderer for both live public forms and builder previews.
 * When `values`/`onChange` are omitted, maintains local interactive state for previewing.
 */
export function FormFieldsRenderer({
  elements,
  values: controlledValues,
  errors = {},
  onChange,
}: FormFieldsRendererProps) {
  const [localValues, setLocalValues] = useState<Record<string, unknown>>({});
  const formValues = controlledValues ?? localValues;

  const handleChange = (elementId: string, value: unknown) => {
    if (onChange) {
      onChange(elementId, value);
    } else {
      setLocalValues((prev) => ({ ...prev, [elementId]: value }));
    }
  };

  return (
    <>
      {elements.map((element) => {
        const label = readText(element, "label", "Field");
        const fieldId = `form-field-${element.id}`;
        const helperText =
          typeof element.extraAttributes?.helperText === "string"
            ? element.extraAttributes.helperText.trim()
            : "";
        const required = Boolean(element.extraAttributes?.required);
        const error = errors[element.id];

        switch (element.type) {
          case "H1":
            return (
              <h1
                key={element.id}
                className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
              >
                {readText(element, "text", "Heading")}
              </h1>
            );
          case "H2":
            return (
              <h2
                key={element.id}
                className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
              >
                {readText(element, "text", "Section")}
              </h2>
            );
          case "Paragraph":
            return (
              <p
                key={element.id}
                className="text-sm leading-relaxed text-muted-foreground"
              >
                {readText(element, "text", "")}
              </p>
            );
          case "Label":
            return (
              <div key={element.id} className="space-y-1">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Tag className="size-3.5 text-primary" />
                  <span>{readText(element, "text", "Label text")}</span>
                  {required ? <span className="ml-1 text-primary">*</span> : null}
                </span>
                {element.extraAttributes?.helperText ? (
                  <p className="text-xs text-muted-foreground">
                    {readText(element, "helperText", "")}
                  </p>
                ) : null}
              </div>
            );
          case "Separator":
            return <hr key={element.id} className="border-border/70" />;
          case "Spacer": {
            const height = Math.min(
              320,
              Math.max(8, Number(element.extraAttributes?.height) || 64),
            );
            return (
              <div
                key={element.id}
                style={{ height: `${height}px` }}
                aria-hidden="true"
              />
            );
          }
          case "DatePicker": {
            const selectedDate = parseDateValue(formValues[element.id]);
            const minDate = parseDateValue(element.extraAttributes?.minDate);
            const maxDate = parseDateValue(element.extraAttributes?.maxDate);
            return (
              <div key={element.id} className="space-y-1.5">
                <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
                  {label}
                  {required ? <span className="ml-1 text-primary">*</span> : null}
                </label>
                <Popover>
                  <PopoverTrigger
                    id={fieldId}
                    className="flex h-10 w-full items-center justify-start rounded-lg border border-border/70 bg-background px-3 text-left text-sm text-foreground outline-none transition-colors hover:bg-muted/40 focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >
                    {selectedDate
                      ? selectedDate.toLocaleDateString()
                      : "Pick a date"}
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      disabled={(date) => {
                        if (minDate && date < minDate) return true;
                        if (maxDate && date > maxDate) return true;
                        return false;
                      }}
                      onSelect={(date) =>
                        handleChange(element.id, date ? formatDateValue(date) : "")
                      }
                    />
                  </PopoverContent>
                </Popover>
                {helperText ? (
                  <p className="text-xs text-muted-foreground">{helperText}</p>
                ) : null}
                {error ? (
                  <p className="text-xs text-destructive">{error}</p>
                ) : null}
              </div>
            );
          }
          case "Select": {
            const options = readOptions(element);
            return (
              <div key={element.id} className="space-y-1.5">
                <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
                  {label}
                  {required ? <span className="ml-1 text-primary">*</span> : null}
                </label>
                <div className="flex items-center gap-2">
                  <List className="size-4 shrink-0 text-primary" />
                  <Select
                    value={String(formValues[element.id] ?? "")}
                    onValueChange={(value) => handleChange(element.id, value)}
                  >
                    <SelectTrigger
                      id={fieldId}
                      className="h-10 w-full rounded-lg border-border/70 bg-background text-foreground"
                    >
                      <SelectValue placeholder="Select an option..." />
                    </SelectTrigger>
                    <SelectContent>
                      {options.map((opt, idx) => (
                        <SelectItem key={`${opt}-${idx}`} value={opt}>
                          {opt}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {helperText ? (
                  <p className="text-xs text-muted-foreground">{helperText}</p>
                ) : null}
                {error ? (
                  <p className="text-xs text-destructive">{error}</p>
                ) : null}
              </div>
            );
          }
          case "NumberField": {
            const rawMin = element.extraAttributes?.min;
            const rawMax = element.extraAttributes?.max;
            const min = rawMin !== "" && rawMin !== undefined ? Number(rawMin) : Number.NaN;
            const max = rawMax !== "" && rawMax !== undefined ? Number(rawMax) : Number.NaN;
            return (
              <div key={element.id} className="space-y-1.5">
                <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
                  {label}
                  {required ? <span className="ml-1 text-primary">*</span> : null}
                </label>
                <div className="flex items-center gap-2">
                  <Hash className="size-4 shrink-0 text-primary" />
                  <input
                    id={fieldId}
                    type="number"
                    min={Number.isFinite(min) ? min : undefined}
                    max={Number.isFinite(max) ? max : undefined}
                    placeholder={readText(
                      element,
                      "placeholder",
                      "Enter a number...",
                    )}
                    value={String(formValues[element.id] ?? "")}
                    onChange={(e) => handleChange(element.id, e.target.value)}
                    className="h-10 w-full rounded-lg border border-border/70 bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                {helperText ? (
                  <p className="text-xs text-muted-foreground">{helperText}</p>
                ) : null}
                {error ? (
                  <p className="text-xs text-destructive">{error}</p>
                ) : null}
              </div>
            );
          }
          case "Checkbox": {
            const options = readCheckboxOptions(element);
            const hasOptions = options.length > 0;

            if (hasOptions) {
              const selected = Array.isArray(formValues[element.id])
                ? (formValues[element.id] as string[])
                : [];

              return (
                <fieldset key={element.id} className="space-y-2">
                  <legend className="text-sm font-medium text-foreground">
                    <CheckSquare className="mr-1.5 inline size-4 text-primary" />
                    {label}
                    {required ? <span className="ml-1 text-primary">*</span> : null}
                  </legend>
                  <div className="space-y-1.5 pl-6">
                    {options.map((opt, idx) => (
                      <label
                        key={`${opt}-${idx}`}
                        className="flex cursor-pointer items-center gap-2.5 text-sm text-muted-foreground hover:text-foreground"
                      >
                        <Checkbox
                          name={element.id}
                          value={opt}
                          checked={selected.includes(opt)}
                          onCheckedChange={(checked) => {
                            const next =
                              checked === true
                                ? [...selected, opt]
                                : selected.filter((item) => item !== opt);
                            handleChange(element.id, next);
                          }}
                          aria-label={opt}
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                  {helperText ? (
                    <p className="text-xs text-muted-foreground">{helperText}</p>
                  ) : null}
                  {error ? (
                    <p className="text-xs text-destructive">{error}</p>
                  ) : null}
                </fieldset>
              );
            }

            return (
              <div key={element.id} className="space-y-1">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-foreground">
                  <Checkbox
                    checked={Boolean(formValues[element.id] ?? false)}
                    onCheckedChange={(checked) =>
                      handleChange(element.id, checked === true)
                    }
                    aria-label={label}
                  />
                  <span>
                    {label}
                    {required ? <span className="ml-1 text-primary">*</span> : null}
                  </span>
                </label>
                {helperText ? (
                  <p className="pl-6 text-xs text-muted-foreground">{helperText}</p>
                ) : null}
                {error ? (
                  <p className="text-xs text-destructive">{error}</p>
                ) : null}
              </div>
            );
          }
          case "Radio": {
            const options = readOptions(element);
            return (
              <fieldset key={element.id} className="space-y-2">
                <legend className="text-sm font-medium text-foreground">
                  <CircleDot className="mr-1.5 inline size-4 text-primary" />
                  {label}
                  {required ? <span className="ml-1 text-primary">*</span> : null}
                </legend>
                <RadioGroup
                  value={String(formValues[element.id] ?? "")}
                  onValueChange={(value) => handleChange(element.id, value)}
                  className="space-y-1.5 pl-6"
                >
                  {options.map((opt, idx) => (
                    <label
                      key={`${opt}-${idx}`}
                      className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                    >
                      <RadioGroupItem value={opt} aria-label={opt} />
                      <span>{opt}</span>
                    </label>
                  ))}
                </RadioGroup>
                {helperText ? (
                  <p className="text-xs text-muted-foreground">{helperText}</p>
                ) : null}
                {error ? (
                  <p className="text-xs text-destructive">{error}</p>
                ) : null}
              </fieldset>
            );
          }
          case "TextArea": {
            const rows = Math.min(
              12,
              Math.max(2, Number(element.extraAttributes?.rows ?? 4) || 4),
            );
            return (
              <div key={element.id} className="space-y-1.5">
                <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
                  {label}
                  {required ? <span className="ml-1 text-primary">*</span> : null}
                </label>
                <textarea
                  id={fieldId}
                  rows={rows}
                  placeholder={readText(
                    element,
                    "placeholder",
                    "Write your detailed response...",
                  )}
                  value={String(formValues[element.id] ?? "")}
                  onChange={(e) => handleChange(element.id, e.target.value)}
                  className="w-full min-w-0 rounded-lg border border-border/70 bg-background px-3 py-2.5 text-sm wrap-break-word text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground/60"
                />
                {element.extraAttributes?.helperText ? (
                  <p className="text-xs text-muted-foreground">
                    {String(element.extraAttributes.helperText)}
                  </p>
                ) : null}
                {error ? (
                  <p className="text-xs text-destructive">{error}</p>
                ) : null}
              </div>
            );
          }
          case "EmailField":
            return (
              <div key={element.id} className="space-y-1.5">
                <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
                  {label}
                  {required ? <span className="ml-1 text-primary">*</span> : null}
                </label>
                <div className="flex items-center gap-2">
                  <Mail className="size-4 shrink-0 text-primary" />
                  <input
                    id={fieldId}
                    type="email"
                    placeholder={readText(
                      element,
                      "placeholder",
                      "name@example.com",
                    )}
                    value={String(formValues[element.id] ?? "")}
                    onChange={(e) => handleChange(element.id, e.target.value)}
                    className="h-10 w-full rounded-lg border border-border/70 bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground/60"
                  />
                </div>
                {element.extraAttributes?.helperText ? (
                  <p className="text-xs text-muted-foreground">
                    {String(element.extraAttributes.helperText)}
                  </p>
                ) : null}
                {error ? (
                  <p className="text-xs text-destructive">{error}</p>
                ) : null}
              </div>
            );
          case "PhoneField":
            return (
              <div key={element.id} className="space-y-1.5">
                <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
                  {label}
                  {required ? <span className="ml-1 text-primary">*</span> : null}
                </label>
                <div className="flex items-center gap-2">
                  <Phone className="size-4 shrink-0 text-primary" />
                  <input
                    id={fieldId}
                    type="tel"
                    placeholder={readText(
                      element,
                      "placeholder",
                      "+1 (555) 000-0000",
                    )}
                    value={String(formValues[element.id] ?? "")}
                    onChange={(e) => handleChange(element.id, e.target.value)}
                    className="h-10 w-full rounded-lg border border-border/70 bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground/60"
                  />
                </div>
                {element.extraAttributes?.helperText ? (
                  <p className="text-xs text-muted-foreground">
                    {String(element.extraAttributes.helperText)}
                  </p>
                ) : null}
                {error ? (
                  <p className="text-xs text-destructive">{error}</p>
                ) : null}
              </div>
            );
          case "URLField":
            return (
              <div key={element.id} className="space-y-1.5">
                <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
                  {label}
                  {required ? <span className="ml-1 text-primary">*</span> : null}
                </label>
                <div className="flex items-center gap-2">
                  <Link2 className="size-4 shrink-0 text-primary" />
                  <input
                    id={fieldId}
                    type="url"
                    placeholder={readText(
                      element,
                      "placeholder",
                      "https://example.com",
                    )}
                    value={String(formValues[element.id] ?? "")}
                    onChange={(e) => handleChange(element.id, e.target.value)}
                    className="h-10 w-full rounded-lg border border-border/70 bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground/60"
                  />
                </div>
                {element.extraAttributes?.helperText ? (
                  <p className="text-xs text-muted-foreground">
                    {String(element.extraAttributes.helperText)}
                  </p>
                ) : null}
                {error ? (
                  <p className="text-xs text-destructive">{error}</p>
                ) : null}
              </div>
            );
          case "RatingField": {
            const maxRating = Math.min(
              10,
              Math.max(3, Number(element.extraAttributes?.maxRating ?? 5) || 5),
            );
            const currentRating = Number(formValues[element.id] ?? 0) || 0;
            return (
              <div key={element.id} className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  {label}
                  {required ? <span className="ml-1 text-primary">*</span> : null}
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {Array.from({ length: maxRating }, (_, idx) => {
                    const ratingValue = idx + 1;
                    const active = ratingValue <= currentRating;
                    return (
                      <button
                        key={ratingValue}
                        type="button"
                        onClick={() =>
                          handleChange(
                            element.id,
                            currentRating === ratingValue
                              ? ""
                              : String(ratingValue),
                          )
                        }
                        aria-label={`Rate ${ratingValue} out of ${maxRating}`}
                        className={`flex size-9 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                          active
                            ? "border-primary bg-primary/15 text-primary"
                            : "border-border/70 bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground"
                        }`}
                      >
                        <Star
                          className={`size-4 ${active ? "fill-primary" : ""}`}
                        />
                      </button>
                    );
                  })}
                  {currentRating > 0 ? (
                    <span className="ml-2 font-mono text-xs text-muted-foreground">
                      {currentRating} / {maxRating}
                    </span>
                  ) : null}
                </div>
                {element.extraAttributes?.helperText ? (
                  <p className="text-xs text-muted-foreground">
                    {String(element.extraAttributes.helperText)}
                  </p>
                ) : null}
                {error ? (
                  <p className="text-xs text-destructive">{error}</p>
                ) : null}
              </div>
            );
          }
          case "TextField":
          default:
            return (
              <div key={element.id} className="space-y-1.5">
                <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
                  {label}
                  {required ? <span className="ml-1 text-primary">*</span> : null}
                </label>
                <input
                  id={fieldId}
                  type="text"
                  placeholder={readText(
                    element,
                    "placeholder",
                    "Your answer...",
                  )}
                  value={String(formValues[element.id] ?? "")}
                  onChange={(e) => handleChange(element.id, e.target.value)}
                  className="h-10 w-full rounded-lg border border-border/70 bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground/60"
                />
                {element.extraAttributes?.helperText ? (
                  <p className="text-xs text-muted-foreground">
                    {String(element.extraAttributes.helperText)}
                  </p>
                ) : null}
                {error ? (
                  <p className="text-xs text-destructive">{error}</p>
                ) : null}
              </div>
            );
        }
      })}
    </>
  );
}
