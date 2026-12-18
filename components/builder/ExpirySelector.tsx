"use client";

import { useMemo } from "react";

import {
  CalendarIcon,
  Check,
  Clock,
  Infinity as InfinityIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import {
  formatExpiryDateTime,
  parseExpiryDate,
  resolveExpiresAt,
  type FormExpiryInput,
  type FormExpiryPreset,
} from "@/lib/form-expiry";
import { cn } from "@/lib/utils";

const EXPIRY_OPTION_ITEMS: Array<{
  value: FormExpiryPreset;
  code: string;
  label: string;
  hint: string;
  fullWidth?: boolean;
}> = [
  { value: "7_days", code: "01", label: "7 days", hint: "Short campaign" },
  { value: "1_month", code: "02", label: "1 month", hint: "Standard window" },
  { value: "7_months", code: "03", label: "7 months", hint: "Long-term intake" },
  { value: "custom", code: "04", label: "Custom", hint: "Pick date & time" },
  {
    value: "never",
    code: "05",
    label: "Never",
    hint: "Stays open until unpublished",
    fullWidth: true,
  },
];

function formatTimeInputValue(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function combineDateAndTime(date: Date, time: string): Date | null {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  const combined = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    hours,
    minutes,
    0,
    0,
  );
  return Number.isNaN(combined.getTime()) ? null : combined;
}

export function getInitialExpirySelection(
  currentExpiresAt: Date | string | null | undefined,
  options: { requireFreshChoice: boolean },
): {
  preset: FormExpiryPreset | null;
  customDate: Date | undefined;
  customTime: string;
} {
  if (options.requireFreshChoice) {
    return {
      preset: null,
      customDate: undefined,
      customTime: "23:59",
    };
  }

  const parsed = parseExpiryDate(currentExpiresAt);
  if (!parsed) {
    return {
      preset: "never",
      customDate: undefined,
      customTime: "23:59",
    };
  }

  return {
    preset: "custom",
    customDate: parsed,
    customTime: formatTimeInputValue(parsed),
  };
}

export function buildExpiryInput(
  preset: FormExpiryPreset | null,
  customDate: Date | undefined,
  customTime: string,
):
  | { ok: true; input: FormExpiryInput; previewDate: Date | null }
  | { ok: false; error: string } {
  if (!preset) {
    return { ok: false, error: "Select an expiry option to continue." };
  }

  if (preset === "custom") {
    if (!customDate) {
      return { ok: false, error: "Pick a closing date for custom expiry." };
    }
    const combined = combineDateAndTime(customDate, customTime);
    if (!combined) {
      return { ok: false, error: "Enter a valid closing time." };
    }
    const input: FormExpiryInput = {
      mode: "custom",
      expiresAt: combined.toISOString(),
    };
    try {
      const previewDate = resolveExpiresAt(input);
      return { ok: true, input, previewDate };
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error ? error.message : "Invalid custom expiry date.",
      };
    }
  }

  const input: FormExpiryInput = { mode: preset };
  return {
    ok: true,
    input,
    previewDate: resolveExpiresAt(input),
  };
}

export function ExpirySelector({
  preset,
  onPresetChange,
  customDate,
  onCustomDateChange,
  customTime,
  onCustomTimeChange,
  compact = false,
}: {
  preset: FormExpiryPreset | null;
  onPresetChange: (preset: FormExpiryPreset) => void;
  customDate: Date | undefined;
  onCustomDateChange: (date: Date | undefined) => void;
  customTime: string;
  onCustomTimeChange: (time: string) => void;
  compact?: boolean;
}) {
  const startOfToday = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const resolution = buildExpiryInput(preset, customDate, customTime);

  return (
    <div className="bg-background">
      {/* Swiss micro-header */}
      <div
        className={cn(
          "flex items-center justify-between border-b border-border bg-muted/20",
          compact ? "px-4 py-2" : "px-6 py-2.5",
        )}
      >
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Form expiry
        </span>
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
          Required
        </span>
      </div>

      {/* Sharp hairline architectural grid */}
      <div
        role="radiogroup"
        aria-label="Form expiry options"
        className="grid grid-cols-2 gap-px border-b border-border bg-border"
      >
        {EXPIRY_OPTION_ITEMS.map((item) => {
          const selected = preset === item.value;
          return (
            <button
              key={item.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onPresetChange(item.value)}
              className={cn(
                "group relative flex items-start gap-3 rounded-none bg-background text-left transition-colors duration-150 outline-none focus-visible:bg-muted/50",
                compact ? "px-3.5 py-3" : "px-5 py-3.5",
                item.fullWidth && "col-span-2",
                selected
                  ? "bg-muted/40"
                  : "hover:bg-muted/30",
              )}
            >
              {/* Crisp solid primary left rail (matches ResponseDetailSheet) */}
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-y-0 left-0 w-1 bg-primary transition-opacity duration-150",
                  selected ? "opacity-100" : "opacity-0 group-hover:opacity-60",
                )}
              />

              <span
                className={cn(
                  "mt-0.5 shrink-0 font-mono text-xs font-semibold tabular-nums transition-colors duration-150",
                  selected
                    ? "text-primary"
                    : "text-muted-foreground/55 group-hover:text-muted-foreground",
                )}
              >
                {item.code}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-[-0.01em] text-foreground">
                    {item.label}
                  </span>
                  {selected ? (
                    <span className="inline-flex size-4 shrink-0 items-center justify-center bg-primary text-primary-foreground">
                      <Check className="size-3 stroke-[2.5]" />
                    </span>
                  ) : null}
                </div>
                <span className="mt-0.5 block text-[11px] leading-tight text-muted-foreground">
                  {item.hint}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Sharp custom date/time sub-grid */}
      {preset === "custom" ? (
        <div className="grid grid-cols-1 gap-px border-b border-border bg-border sm:grid-cols-[1fr_8.5rem]">
          <div className={cn("bg-background", compact ? "px-4 py-2.5" : "px-5 py-3")}>
            <Label className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Closing date
            </Label>
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className={cn(
                      "mt-1.5 h-8 w-full justify-start gap-2 rounded-none border-border bg-card px-2.5 text-xs font-medium shadow-none hover:border-primary/50 hover:bg-muted/40",
                      !customDate && "text-muted-foreground",
                    )}
                  />
                }
              >
                <CalendarIcon className="size-3.5 shrink-0 text-primary" />
                <span className="truncate tabular-nums">
                  {customDate
                    ? customDate.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "Pick a date"}
                </span>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-auto rounded-none border border-border p-0 shadow-xl ring-0">
                <Calendar
                  mode="single"
                  selected={customDate}
                  onSelect={onCustomDateChange}
                  disabled={(date) => date < startOfToday}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className={cn("bg-background", compact ? "px-4 py-2.5" : "px-5 py-3")}>
            <Label
              htmlFor="form-expiry-time"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground"
            >
              Time
            </Label>
            <Input
              id="form-expiry-time"
              type="time"
              value={customTime}
              onChange={(event) => onCustomTimeChange(event.target.value)}
              className="mt-1.5 h-8 rounded-none border-border bg-card px-2.5 font-mono text-xs tabular-nums focus-visible:border-primary focus-visible:ring-0"
            />
          </div>
        </div>
      ) : null}

      {/* Sharp status strip */}
      <div
        className={cn(
          "flex items-center gap-2.5 border-b border-border bg-muted/25 text-xs",
          compact ? "px-4 py-2.5" : "px-6 py-3",
        )}
      >
        {preset === "never" ? (
          <InfinityIcon className="size-3.5 shrink-0 text-primary" />
        ) : (
          <Clock
            className={cn(
              "size-3.5 shrink-0",
              resolution.ok ? "text-primary" : "text-muted-foreground",
            )}
          />
        )}
        {resolution.ok ? (
          <span className="text-muted-foreground">
            {resolution.previewDate ? (
              <>
                Closes on{" "}
                <span className="font-mono text-[11px] font-semibold tabular-nums text-foreground">
                  {formatExpiryDateTime(resolution.previewDate)}
                </span>
              </>
            ) : (
              "No automatic expiration — stays open until unpublished."
            )}
          </span>
        ) : (
          <span
            className={cn(
              preset === null ? "text-muted-foreground" : "text-destructive",
            )}
          >
            {resolution.error}
          </span>
        )}
      </div>
    </div>
  );
}
