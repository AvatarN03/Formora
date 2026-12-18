import { addDays, addMonths, addYears, formatDistanceToNowStrict } from "date-fns";
import z from "zod";

export const EXPIRY_PRESETS = [
  "7_days",
  "1_month",
  "7_months",
  "custom",
  "never",
] as const;

export type FormExpiryPreset = (typeof EXPIRY_PRESETS)[number];
export type FormLifecycleStatus = "draft" | "live" | "expired";

export const MIN_CUSTOM_EXPIRY_LEAD_MS = 60_000;
export const MAX_CUSTOM_EXPIRY_YEARS = 10;

export const formExpirySchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.enum(["7_days", "1_month", "7_months", "never"]),
  }),
  z.object({
    mode: z.literal("custom"),
    expiresAt: z.string().trim().min(1, "Please select a custom expiry date and time."),
  }),
]);

export type FormExpiryInput = z.infer<typeof formExpirySchema>;

/** Parses a Date or ISO timestamp into a valid Date instance, or null if unset/invalid. */
export function parseExpiryDate(
  expiresAt: Date | string | null | undefined,
): Date | null {
  if (!expiresAt) return null;
  const parsed = expiresAt instanceof Date ? new Date(expiresAt.getTime()) : new Date(expiresAt);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Resolves a validated expiry choice into a UTC Date (or null for "never").
 * Throws a user-facing Error if a custom timestamp is invalid, too soon, or too far in the future.
 */
export function resolveExpiresAt(
  input: FormExpiryInput,
  now: Date = new Date(),
): Date | null {
  const parsed = formExpirySchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Please select an expiry option.");
  }

  const data = parsed.data;
  switch (data.mode) {
    case "7_days":
      return addDays(now, 7);
    case "1_month":
      return addMonths(now, 1);
    case "7_months":
      return addMonths(now, 7);
    case "never":
      return null;
    case "custom": {
      const target = new Date(data.expiresAt);
      if (Number.isNaN(target.getTime())) {
        throw new Error("Invalid custom expiry date.");
      }
      if (target.getTime() < now.getTime() + MIN_CUSTOM_EXPIRY_LEAD_MS) {
        throw new Error("Expiry date must be at least 1 minute in the future.");
      }
      const maxTarget = addYears(now, MAX_CUSTOM_EXPIRY_YEARS);
      if (target.getTime() > maxTarget.getTime()) {
        throw new Error(
          `Expiry date cannot be more than ${MAX_CUSTOM_EXPIRY_YEARS} years from now.`,
        );
      }
      return target;
    }
  }
}

/** Returns true when a form has an expiry timestamp at or before `now`. */
export function isFormExpired(
  expiresAt: Date | string | null | undefined,
  now: Date = new Date(),
): boolean {
  const parsed = parseExpiryDate(expiresAt);
  return parsed !== null && parsed.getTime() <= now.getTime();
}

/** Returns true only when a form is published and not expired. */
export function isFormLive(
  form: { published: boolean; expiresAt?: Date | string | null },
  now: Date = new Date(),
): boolean {
  return form.published && !isFormExpired(form.expiresAt, now);
}

/** Computes the canonical lifecycle status for dashboard badges and filters. */
export function getFormLifecycleStatus(
  form: { published: boolean; expiresAt?: Date | string | null },
  now: Date = new Date(),
): FormLifecycleStatus {
  if (!form.published) return "draft";
  return isFormExpired(form.expiresAt, now) ? "expired" : "live";
}

/** Formats an expiry timestamp for human-readable display in UTC/local UI badges. */
export function formatExpiryDateTime(
  expiresAt: Date | string,
  options?: { timeZone?: string },
): string {
  const parsed = parseExpiryDate(expiresAt);
  if (!parsed) return "Invalid date";

  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    ...(options?.timeZone ? { timeZone: options.timeZone } : {}),
  });
}

/** Formats a concise relative summary such as "Expires in 7 days", "Expired 2 hours ago", or "Never expires". */
export function formatExpirySummary(
  expiresAt: Date | string | null | undefined,
  now: Date = new Date(),
): string {
  const parsed = parseExpiryDate(expiresAt);
  if (!parsed) return "Never expires";

  const distance = formatDistanceToNowStrict(parsed, { unit: undefined });
  return parsed.getTime() <= now.getTime()
    ? `Expired ${distance} ago`
    : `Expires in ${distance}`;
}
