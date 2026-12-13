"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { CalendarDays } from "lucide-react";
import type { DateRange } from "react-day-picker";

import {
  buildActivityChart,
  type ActivityGranularity,
  type ActivityPreset,
} from "@/lib/response-analytics";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const PRESET_LABELS: Record<ActivityPreset, string> = {
  "7d": "Last 7 Days",
  "30d": "Last 30 Days",
  this_month: "This Month",
  last_month: "Last Month",
  all: "All Time",
  custom: "Custom Range",
};

const GRANULARITY_LABELS: Record<ActivityGranularity, string> = {
  day: "Daily",
  week: "Weekly",
  month: "Monthly",
};

function formatRangeButtonLabel(range: DateRange | undefined) {
  if (!range?.from) return "Pick date range";
  const fromStr = range.from.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  if (!range.to || range.from.getTime() === range.to.getTime()) {
    return fromStr;
  }
  const toStr = range.to.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  return `${fromStr} – ${toStr}`;
}

const emptySubscribe = () => () => {};

function pickDefaultPreset(dates: Date[], nowTime: number): ActivityPreset {
  const sevenDaysAgo = nowTime - 7 * 86_400_000;
  const thirtyDaysAgo = nowTime - 30 * 86_400_000;

  if (dates.some((date) => date.getTime() >= sevenDaysAgo)) return "7d";
  if (dates.some((date) => date.getTime() >= thirtyDaysAgo)) return "30d";
  return dates.length > 0 ? "all" : "7d";
}

export default function ActivityTrendChart({
  submissionDates,
  initialNowIso,
}: {
  submissionDates: string[];
  initialNowIso?: string;
}) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const parsedDates = useMemo(
    () => submissionDates.map((iso) => new Date(iso)),
    [submissionDates],
  );

  const initialNow = useMemo(() => {
    if (initialNowIso) {
      const parsed = new Date(initialNowIso);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    const latestTime = parsedDates.reduce(
      (max, date) => (Number.isNaN(date.getTime()) ? max : Math.max(max, date.getTime())),
      0,
    );
    return latestTime > 0 ? new Date(latestTime) : new Date(0);
  }, [initialNowIso, parsedDates]);

  const [preset, setPreset] = useState<ActivityPreset>(() =>
    pickDefaultPreset(parsedDates, initialNow.getTime()),
  );
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [customRange, setCustomRange] = useState<DateRange | undefined>(() => {
    const end = new Date(initialNow.getTime());
    const start = new Date(initialNow.getTime());
    start.setUTCDate(end.getUTCDate() - 29);
    return { from: start, to: end };
  });

  const chart = useMemo(
    () =>
      buildActivityChart(parsedDates, {
        preset,
        customFrom: customRange?.from,
        customTo: customRange?.to,
        now: mounted ? undefined : initialNow,
        useUtc: !mounted,
      }),
    [parsedDates, preset, customRange, mounted, initialNow],
  );

  const maxCount = Math.max(1, ...chart.buckets.map((bucket) => bucket.count));
  const showBarLabels = chart.buckets.length <= 7;

  return (
    <section className="rounded-2xl border border-border/60 bg-card/75 p-5 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
              Activity trend
            </p>
            <span className="rounded-full border border-border/70 bg-muted/60 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
              {GRANULARITY_LABELS[chart.granularity]}
            </span>
          </div>
          <h2 className="mt-1 text-base font-semibold tracking-tight">
            Submissions · {PRESET_LABELS[preset]}
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
            {chart.total.toLocaleString()} response{chart.total === 1 ? "" : "s"}
          </span>

          <div className="flex items-center gap-2">
            <Select
              value={preset}
              onValueChange={(value) => {
                if (!value) return;
                const next = value as ActivityPreset;
                setPreset(next);
                if (next === "custom") {
                  setDatePickerOpen(true);
                }
              }}
            >
              <SelectTrigger
                size="sm"
                className="h-8 min-w-36 rounded-lg border-border/70 bg-background/80 px-3 text-xs font-medium"
                aria-label="Activity date range"
              >
                <SelectValue>{PRESET_LABELS[preset]}</SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="7d">Last 7 Days</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
                <SelectItem value="this_month">This Month</SelectItem>
                <SelectItem value="last_month">Last Month</SelectItem>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>

            {preset === "custom" ? (
              <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 rounded-lg border-border/70 bg-background/80 px-2.5 text-xs font-medium"
                    />
                  }
                >
                  <CalendarDays className="size-3.5 text-primary" />
                  <span className="font-mono text-[11px] tabular-nums">
                    {formatRangeButtonLabel(customRange)}
                  </span>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-auto p-0">
                  <Calendar
                    mode="range"
                    selected={customRange}
                    onSelect={(range) => setCustomRange(range)}
                    defaultMonth={customRange?.to ?? customRange?.from}
                    disabled={mounted ? { after: new Date() } : undefined}
                    numberOfMonths={1}
                  />
                </PopoverContent>
              </Popover>
            ) : null}
          </div>
        </div>
      </div>

      {/* Bars */}
      <div className="mt-5 flex h-28 items-end gap-2 sm:gap-2.5">
        {chart.buckets.map((bucket) => {
          const heightPercent =
            bucket.count > 0
              ? Math.max(14, Math.round((bucket.count / maxCount) * 100))
              : 4;

          return (
            <div
              key={bucket.key}
              className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
              title={`${bucket.rangeLabel}: ${bucket.count} response${bucket.count === 1 ? "" : "s"}`}
            >
              <span
                className={
                  showBarLabels && bucket.count > 0
                    ? "font-mono text-[10px] tabular-nums text-foreground/80"
                    : "font-mono text-[10px] tabular-nums text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                }
              >
                {bucket.count}
              </span>
              <div
                className={
                  bucket.count > 0
                    ? "w-full max-w-14 rounded-t-md bg-primary/85 transition-colors group-hover:bg-primary"
                    : "w-full max-w-14 rounded-t-md bg-border/60"
                }
                style={{ height: `${heightPercent}%` }}
              />
            </div>
          );
        })}
      </div>

      {showBarLabels ? (
        <div className="mt-2 flex items-center gap-2 border-t border-border/50 pt-2 sm:gap-2.5">
          {chart.buckets.map((bucket) => (
            <div
              key={`${bucket.key}-label`}
              className="min-w-0 flex-1 text-center font-mono text-[10px] uppercase tracking-[0.06em] text-muted-foreground"
              title={bucket.rangeLabel}
            >
              <span className="block truncate">{bucket.label}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-2 flex items-center justify-between border-t border-border/50 pt-2 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
          <span>{chart.startLabel}</span>
          <span>{chart.endLabel}</span>
        </div>
      )}

      {chart.granularity === "week" ? (
        <p className="mt-2 font-mono text-[10px] text-muted-foreground">
          Grouped weekly ({chart.startLabel} – {chart.endLabel}) · hover a bar for exact week dates.
        </p>
      ) : null}
    </section>
  );
}
