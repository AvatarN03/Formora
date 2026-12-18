"use client";

import { useState } from "react";

import { CalendarOff, Clock, Infinity as InfinityIcon, Loader2 } from "lucide-react";

import {
  ExpirySelector,
  buildExpiryInput,
  getInitialExpirySelection,
} from "@/components/builder/ExpirySelector";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "@/components/ui/toast";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { updateFormExpiry } from "@/actions/form";

import {
  formatExpiryDateTime,
  formatExpirySummary,
  isFormExpired,
  type FormExpiryPreset,
} from "@/lib/form-expiry";
import { cn } from "@/lib/utils";

export default function ExpiryControl({
  formId,
  expiresAt,
  onExpiryUpdated,
}: {
  formId: string;
  expiresAt: Date | string | null;
  onExpiryUpdated: (nextExpiresAt: Date | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const expired = isFormExpired(expiresAt);

  const [preset, setPreset] = useState<FormExpiryPreset | null>(() =>
    getInitialExpirySelection(expiresAt, { requireFreshChoice: expired }).preset,
  );
  const [customDate, setCustomDate] = useState<Date | undefined>(() =>
    getInitialExpirySelection(expiresAt, { requireFreshChoice: expired }).customDate,
  );
  const [customTime, setCustomTime] = useState<string>(() =>
    getInitialExpirySelection(expiresAt, { requireFreshChoice: expired }).customTime,
  );

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      const initial = getInitialExpirySelection(expiresAt, {
        requireFreshChoice: expired,
      });
      setPreset(initial.preset);
      setCustomDate(initial.customDate);
      setCustomTime(initial.customTime);
    }
  };

  const resolution = buildExpiryInput(preset, customDate, customTime);

  const handleSave = async () => {
    if (isSaving || !resolution.ok) return;
    setIsSaving(true);
    try {
      const result = await updateFormExpiry(formId, resolution.input);
      onExpiryUpdated(result.expiresAt);
      setOpen(false);
      toast.add({
        title: "Form expiry updated",
        description: result.expiresAt
          ? `Closes on ${formatExpiryDateTime(result.expiresAt)}.`
          : "Form will remain open until unpublished.",
        type: "success",
      });
    } catch (error) {
      toast.add({
        title: "Unable to update expiry",
        description: error instanceof Error ? error.message : "Please try again.",
        type: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const label = expired
    ? "Expired"
    : expiresAt === null
      ? "Never expires"
      : formatExpirySummary(expiresAt);

  const Icon = expired
    ? CalendarOff
    : expiresAt === null
      ? InfinityIcon
      : Clock;

  return (
    <TooltipProvider>
      <Popover open={open} onOpenChange={handleOpenChange}>
        <Tooltip>
          <TooltipTrigger render={<div className="flex min-w-0" />}>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Manage form expiry"
                  className={cn(
                    "h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium shadow-2xs sm:px-3",
                    expired
                      ? "border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300"
                      : "border-border/70 bg-card/80 text-foreground hover:bg-muted/60",
                  )}
                />
              }
            >
              <Icon className="size-3.5 shrink-0" />
              <span className="max-w-36 truncate">{label}</span>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            {expired
              ? "Form has expired — click to extend or change the closing date."
              : expiresAt
                ? `Closes on ${formatExpiryDateTime(expiresAt)} — click to change.`
                : "Form never expires — click to set a closing date."}
          </TooltipContent>
        </Tooltip>

        <PopoverContent
          align="end"
          className="w-[min(92vw,24rem)] overflow-hidden rounded-none border border-border border-t-4 border-t-primary bg-background p-0 shadow-2xl ring-0"
        >
          <div>
            <ExpirySelector
              compact
              preset={preset}
              onPresetChange={setPreset}
              customDate={customDate}
              onCustomDateChange={setCustomDate}
              customTime={customTime}
              onCustomTimeChange={setCustomTime}
            />

            <div className="flex items-center justify-end gap-2 bg-muted/20 px-4 py-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-none"
                onClick={() => setOpen(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                className="rounded-none"
                onClick={() => void handleSave()}
                disabled={isSaving || !resolution.ok}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Saving...
                  </>
                ) : expired ? (
                  "Reopen & save"
                ) : (
                  "Save expiry"
                )}
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </TooltipProvider>
  );
}
