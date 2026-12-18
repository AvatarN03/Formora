"use client";

import { useState } from "react";

import { Gauge } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { updateFormRateLimit } from "@/actions/form";

const options = [0, 1, 5, 10, 25, 50];

export default function RateLimitControl({
  formId,
  initialRateLimit,
  lockedByIpPolicy = false,
}: {
  formId: string;
  initialRateLimit: number;
  lockedByIpPolicy?: boolean;
}) {
  const [rateLimit, setRateLimit] = useState(initialRateLimit);
  const [prevInitialRateLimit, setPrevInitialRateLimit] = useState(initialRateLimit);
  const [isSaving, setIsSaving] = useState(false);

  if (initialRateLimit !== prevInitialRateLimit) {
    setPrevInitialRateLimit(initialRateLimit);
    setRateLimit(initialRateLimit);
  }

  const updateLimit = async (value: string) => {
    const nextLimit = Number(value);
    const previousLimit = rateLimit;
    setRateLimit(nextLimit);
    setIsSaving(true);

    try {
      await updateFormRateLimit(formId, nextLimit);
      toast.add({
        title: "Rate limit updated",
        description:
          nextLimit === 0
            ? "Network-based rate limiting is disabled."
            : `Each network can submit up to ${nextLimit} response${nextLimit === 1 ? "" : "s"} per hour.`,
        type: "success",
      });
    } catch {
      setRateLimit(previousLimit);
      toast.add({
        title: "Unable to update rate limit",
        description: "Please try again.",
        type: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger render={<div className="flex min-w-0" />}>
          <Select
            value={String(rateLimit)}
            onValueChange={(value) => value && void updateLimit(value)}
            disabled={isSaving || lockedByIpPolicy}
          >
            <SelectTrigger
              size="sm"
              className="h-8 w-auto justify-between rounded-lg rounded-l-none border border-l-0 border-border/70 bg-card/80 px-2.5 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-muted/60 sm:w-51 sm:px-3"
              aria-label="Network response limit"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <Gauge className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <SelectValue>
                  <span className="sm:hidden">
                    {lockedByIpPolicy
                      ? "1/IP"
                      : rateLimit === 0
                        ? "Off"
                        : `${rateLimit}/hr`}
                  </span>
                  <span className="hidden sm:inline">
                    {lockedByIpPolicy
                      ? "1 per IP (strict)"
                      : rateLimit === 0
                        ? "Network limit off"
                        : `${rateLimit} per network / hour`}
                  </span>
                </SelectValue>
              </span>
            </SelectTrigger>
            <SelectContent
              align="end"
              alignItemWithTrigger={false}
              className="w-auto min-w-48"
            >
              {options.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {option === 0 ? "Network limit off" : `${option} per network / hour`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {lockedByIpPolicy
            ? "Strict IP mode is active — each IP address is limited to one response total."
            : "Network rate limit — cap submissions from the same network per hour."}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
