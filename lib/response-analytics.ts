export const RESPONSE_FIELD_TYPES = new Set([
  "TextField",
  "TextArea",
  "EmailField",
  "PhoneField",
  "URLField",
  "RatingField",
  "NumberField",
  "DatePicker",
  "Select",
  "Checkbox",
  "Radio",
]);

export const CHOICE_FIELD_TYPES = new Set(["Select", "Radio", "Checkbox"]);

export type ResponseColumn = {
  id: string;
  label: string;
  type: string;
  options: string[];
  maxRating?: number;
};

export type DistributionItem = {
  label: string;
  count: number;
  percent: number;
};

export type ResponseInsight = ResponseColumn & {
  answered: number;
  total: number;
  answerRate: number;
  distribution: DistributionItem[];
  average?: number;
  range?: string;
  dateRange?: string;
  recentSamples: string[];
};

export type ActivityDay = {
  dateKey: string;
  label: string;
  count: number;
};

export type ActivityPreset =
  | "7d"
  | "30d"
  | "this_month"
  | "last_month"
  | "all"
  | "custom";

export type ActivityGranularity = "day" | "week" | "month";

export type ActivityBucket = {
  key: string;
  label: string;
  rangeLabel: string;
  count: number;
};

export type ActivityChartResult = {
  buckets: ActivityBucket[];
  granularity: ActivityGranularity;
  total: number;
  startLabel: string;
  endLabel: string;
};

export function getResponseColumns(content: string): ResponseColumn[] {
  try {
    const parsed: unknown = JSON.parse(content);
    if (!Array.isArray(parsed)) return [];

    return parsed.flatMap((element) => {
      if (!element || typeof element !== "object") return [];
      const item = element as {
        id?: unknown;
        type?: unknown;
        extraAttributes?: Record<string, unknown>;
      };

      const type = String(item.type ?? "");
      if (typeof item.id !== "string" || !RESPONSE_FIELD_TYPES.has(type)) {
        return [];
      }

      const label = item.extraAttributes?.label;
      const rawOptions = item.extraAttributes?.options;
      const rawMaxRating = Number(item.extraAttributes?.maxRating ?? 5);
      const maxRating =
        type === "RatingField"
          ? Math.min(10, Math.max(3, Number.isFinite(rawMaxRating) ? rawMaxRating : 5))
          : undefined;

      return [
        {
          id: item.id,
          label: typeof label === "string" && label.trim() ? label.trim() : "Untitled field",
          type,
          options: Array.isArray(rawOptions)
            ? rawOptions.filter((option): option is string => typeof option === "string")
            : [],
          maxRating,
        },
      ];
    });
  } catch {
    return [];
  }
}

export function mergeHistoricalResponseColumns(
  columns: ResponseColumn[],
  responses: Array<Record<string, unknown>>,
  fallbackContent?: string | null,
): ResponseColumn[] {
  const merged = [...columns];
  const knownIds = new Set(columns.map((column) => column.id));
  const fallbackById = new Map(
    fallbackContent
      ? getResponseColumns(fallbackContent).map((column) => [column.id, column])
      : [],
  );

  for (const response of responses) {
    for (const [key, value] of Object.entries(response)) {
      if (knownIds.has(key) || !isAnsweredValue(value)) continue;
      knownIds.add(key);

      const fallbackColumn = fallbackById.get(key);
      if (fallbackColumn) {
        merged.push({
          ...fallbackColumn,
          label: `${fallbackColumn.label} (Archived)`,
        });
      } else {
        merged.push({
          id: key,
          label: `Archived field (${key.slice(0, 6)})`,
          type:
            Array.isArray(value) || typeof value === "boolean"
              ? "Checkbox"
              : "TextField",
          options: [],
        });
      }
    }
  }

  return merged;
}

export function parseResponse(content: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(content);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export function isAnsweredValue(value: unknown): boolean {
  return (
    value !== undefined &&
    value !== null &&
    value !== "" &&
    !(Array.isArray(value) && value.length === 0)
  );
}

export function formatResponseValue(value: unknown, emptyFallback = "—"): string {
  if (Array.isArray(value)) return value.length > 0 ? value.join(", ") : emptyFallback;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value === null || value === undefined || value === "") return emptyFallback;
  return String(value);
}

export function formatResponseTimestamp(iso: string, useUtc: boolean): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    ...(useUtc ? { timeZone: "UTC" } : {}),
  });
}

export function getResponseInsights(
  columns: ResponseColumn[],
  responses: Array<Record<string, unknown>>,
): ResponseInsight[] {
  return columns.map((column) => {
    const values = responses
      .map((response) => response[column.id])
      .filter(isAnsweredValue);
    const answered = values.length;
    const total = responses.length;
    const answerRate = total > 0 ? Math.round((answered / total) * 100) : 0;

    const counts = new Map<string, number>();

    if (CHOICE_FIELD_TYPES.has(column.type)) {
      if (column.options.length > 0) {
        for (const option of column.options) counts.set(option, 0);
      } else if (column.type === "Checkbox") {
        counts.set("Yes", 0);
        counts.set("No", 0);
      }
    } else if (column.type === "RatingField") {
      const max = column.maxRating ?? 5;
      for (let score = max; score >= 1; score -= 1) {
        counts.set(String(score), 0);
      }
    }

    for (const value of values) {
      const list = Array.isArray(value) ? value : [value];
      for (const item of list) {
        const label = formatResponseValue(item);
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }

    const distribution: DistributionItem[] =
      column.type === "RatingField"
        ? [...counts.entries()]
            .map(([label, count]) => ({
              label,
              count,
              percent: answered > 0 ? Math.round((count / answered) * 100) : 0,
            }))
            .sort((a, b) => Number(b.label) - Number(a.label))
        : [...counts.entries()]
            .map(([label, count]) => ({
              label,
              count,
              percent: answered > 0 ? Math.round((count / answered) * 100) : 0,
            }))
            .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

    const isNumericField = column.type === "NumberField" || column.type === "RatingField";
    const numericValues = isNumericField
      ? values.map((value) => Number(value)).filter((value) => Number.isFinite(value))
      : [];
    const numericStats = numericValues.reduce(
      (stats, value) => ({
        sum: stats.sum + value,
        min: Math.min(stats.min, value),
        max: Math.max(stats.max, value),
      }),
      { sum: 0, min: Infinity, max: -Infinity },
    );
    const average = numericValues.length ? numericStats.sum / numericValues.length : undefined;
    const range = numericValues.length
      ? `${numericStats.min} – ${numericStats.max}`
      : undefined;

    let dateRange: string | undefined;
    if (column.type === "DatePicker") {
      const dates = values
        .filter((value): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value))
        .sort();
      if (dates.length > 0) {
        dateRange =
          dates[0] === dates[dates.length - 1]
            ? dates[0]
            : `${dates[0]} – ${dates[dates.length - 1]}`;
      }
    }

    const recentSamples =
      !CHOICE_FIELD_TYPES.has(column.type) && !isNumericField
        ? values.slice(0, 3).map((value) => formatResponseValue(value))
        : [];

    return {
      ...column,
      answered,
      total,
      answerRate,
      distribution,
      average,
      range,
      dateRange,
      recentSamples,
    };
  });
}

function toUtcDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Builds a fixed-length daily submission series ending at `now` (or the latest
 * submission date if all submissions are older than the window).
 */
export function buildActivitySeries(
  submissionDates: Date[],
  days = 14,
  now = new Date(),
): ActivityDay[] {
  const countsByDay = new Map<string, number>();
  let latestTime = -Infinity;

  for (const date of submissionDates) {
    if (Number.isNaN(date.getTime())) continue;
    const key = toUtcDayKey(date);
    countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
    if (date.getTime() > latestTime) {
      latestTime = date.getTime();
    }
  }

  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const windowStartTime = todayUtc.getTime() - (days - 1) * 86_400_000;
  const endUtc =
    latestTime > -Infinity && latestTime < windowStartTime
      ? (() => {
          const latest = new Date(latestTime);
          return new Date(Date.UTC(latest.getUTCFullYear(), latest.getUTCMonth(), latest.getUTCDate()));
        })()
      : todayUtc;

  const series: ActivityDay[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const day = new Date(endUtc.getTime() - offset * 86_400_000);
    const dateKey = toUtcDayKey(day);
    const label = day.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    series.push({
      dateKey,
      label,
      count: countsByDay.get(dateKey) ?? 0,
    });
  }

  return series;
}

function startOfDay(date: Date, useUtc: boolean): Date {
  return useUtc
    ? new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
    : new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number, useUtc: boolean): Date {
  const next = new Date(date.getTime());
  if (useUtc) {
    next.setUTCDate(next.getUTCDate() + days);
  } else {
    next.setDate(next.getDate() + days);
  }
  return next;
}

function dayDiffInclusive(start: Date, end: Date): number {
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1);
}

function formatShortDate(date: Date, useUtc: boolean): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(useUtc ? { timeZone: "UTC" } : {}),
  });
}

function formatMonthLabel(year: number, monthIndex: number): string {
  return new Date(Date.UTC(year, monthIndex, 1)).toLocaleDateString("en-US", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

function toDayKey(date: Date, useUtc: boolean): string {
  const year = useUtc ? date.getUTCFullYear() : date.getFullYear();
  const month = String((useUtc ? date.getUTCMonth() : date.getMonth()) + 1).padStart(2, "0");
  const day = String(useUtc ? date.getUTCDate() : date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Builds daily, weekly, or monthly submission buckets for the chosen preset or
 * custom date range so multi-week and long-range views stay uncluttered.
 */
export function buildActivityChart(
  submissionDates: Date[],
  options: {
    preset: ActivityPreset;
    customFrom?: Date;
    customTo?: Date;
    now?: Date;
    useUtc?: boolean;
  },
): ActivityChartResult {
  const useUtc = options.useUtc ?? false;
  const today = startOfDay(options.now ?? new Date(), useUtc);

  const validDays: Date[] = [];
  const countsByDay = new Map<string, number>();

  for (const raw of submissionDates) {
    if (Number.isNaN(raw.getTime())) continue;
    const day = startOfDay(raw, useUtc);
    validDays.push(day);
    const key = toDayKey(day, useUtc);
    countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
  }

  let rangeStart: Date;
  let rangeEnd: Date;

  switch (options.preset) {
    case "7d": {
      rangeEnd = today;
      rangeStart = addDays(today, -6, useUtc);
      break;
    }
    case "30d": {
      rangeEnd = today;
      rangeStart = addDays(today, -29, useUtc);
      break;
    }
    case "this_month": {
      rangeEnd = today;
      rangeStart = useUtc
        ? new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))
        : new Date(today.getFullYear(), today.getMonth(), 1);
      break;
    }
    case "last_month": {
      const year = useUtc ? today.getUTCFullYear() : today.getFullYear();
      const month = useUtc ? today.getUTCMonth() : today.getMonth();
      rangeStart = useUtc
        ? new Date(Date.UTC(year, month - 1, 1))
        : new Date(year, month - 1, 1);
      rangeEnd = useUtc
        ? new Date(Date.UTC(year, month, 0))
        : new Date(year, month, 0);
      break;
    }
    case "custom": {
      const from = options.customFrom ? startOfDay(options.customFrom, useUtc) : addDays(today, -29, useUtc);
      const to = options.customTo ? startOfDay(options.customTo, useUtc) : from;
      if (from.getTime() <= to.getTime()) {
        rangeStart = from;
        rangeEnd = to;
      } else {
        rangeStart = to;
        rangeEnd = from;
      }
      break;
    }
    case "all": {
      if (validDays.length === 0) {
        rangeEnd = today;
        rangeStart = addDays(today, -6, useUtc);
      } else {
        const minTime = Math.min(...validDays.map((day) => day.getTime()));
        const maxTime = Math.max(...validDays.map((day) => day.getTime()), today.getTime());
        rangeStart = new Date(minTime);
        rangeEnd = new Date(maxTime);
      }
      break;
    }
  }

  const spanDays = dayDiffInclusive(rangeStart, rangeEnd);
  let granularity: ActivityGranularity;

  if (options.preset === "7d") {
    granularity = "day";
  } else if (options.preset === "30d" || options.preset === "last_month") {
    granularity = "week";
  } else if (spanDays <= 14) {
    granularity = "day";
  } else if (spanDays <= 90) {
    granularity = "week";
  } else {
    granularity = "month";
  }

  const buckets: ActivityBucket[] = [];

  if (granularity === "day") {
    for (let offset = 0; offset < spanDays; offset += 1) {
      const day = addDays(rangeStart, offset, useUtc);
      const key = toDayKey(day, useUtc);
      const label = formatShortDate(day, useUtc);
      buckets.push({
        key,
        label,
        rangeLabel: label,
        count: countsByDay.get(key) ?? 0,
      });
    }
  } else if (granularity === "week") {
    let cursor = rangeStart;
    let weekNumber = 1;

    while (cursor.getTime() <= rangeEnd.getTime()) {
      const candidateEnd = addDays(cursor, 6, useUtc);
      const bucketEnd =
        candidateEnd.getTime() <= rangeEnd.getTime() ? candidateEnd : rangeEnd;

      let count = 0;
      let dayCursor = cursor;
      while (dayCursor.getTime() <= bucketEnd.getTime()) {
        count += countsByDay.get(toDayKey(dayCursor, useUtc)) ?? 0;
        dayCursor = addDays(dayCursor, 1, useUtc);
      }

      const startStr = formatShortDate(cursor, useUtc);
      const endStr = formatShortDate(bucketEnd, useUtc);
      const rangeLabel = startStr === endStr ? startStr : `${startStr} – ${endStr}`;

      buckets.push({
        key: `${toDayKey(cursor, useUtc)}_${toDayKey(bucketEnd, useUtc)}`,
        label: `W${weekNumber}`,
        rangeLabel,
        count,
      });

      weekNumber += 1;
      cursor = addDays(bucketEnd, 1, useUtc);
    }
  } else {
    const startYear = useUtc ? rangeStart.getUTCFullYear() : rangeStart.getFullYear();
    const startMonth = useUtc ? rangeStart.getUTCMonth() : rangeStart.getMonth();
    const endYear = useUtc ? rangeEnd.getUTCFullYear() : rangeEnd.getFullYear();
    const endMonth = useUtc ? rangeEnd.getUTCMonth() : rangeEnd.getMonth();

    const monthCounts = new Map<string, number>();
    for (const day of validDays) {
      if (day.getTime() < rangeStart.getTime() || day.getTime() > rangeEnd.getTime()) {
        continue;
      }
      const y = useUtc ? day.getUTCFullYear() : day.getFullYear();
      const m = useUtc ? day.getUTCMonth() : day.getMonth();
      const key = `${y}-${String(m + 1).padStart(2, "0")}`;
      monthCounts.set(key, (monthCounts.get(key) ?? 0) + 1);
    }

    let year = startYear;
    let month = startMonth;
    while (year < endYear || (year === endYear && month <= endMonth)) {
      const key = `${year}-${String(month + 1).padStart(2, "0")}`;
      const label = formatMonthLabel(year, month);
      buckets.push({
        key,
        label,
        rangeLabel: label,
        count: monthCounts.get(key) ?? 0,
      });
      month += 1;
      if (month > 11) {
        month = 0;
        year += 1;
      }
    }
  }

  return {
    buckets,
    granularity,
    total: buckets.reduce((sum, bucket) => sum + bucket.count, 0),
    startLabel: formatShortDate(rangeStart, useUtc),
    endLabel: formatShortDate(rangeEnd, useUtc),
  };
}

/** Builds a compact pagination sequence with ellipses for large page counts. */
export function getPaginationItems(
  currentPage: number,
  pageCount: number,
): Array<number | "ellipsis"> {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const items: Array<number | "ellipsis"> = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(pageCount - 1, currentPage + 1);

  if (left > 2) items.push("ellipsis");
  for (let page = left; page <= right; page += 1) {
    items.push(page);
  }
  if (right < pageCount - 1) items.push("ellipsis");

  items.push(pageCount);
  return items;
}
