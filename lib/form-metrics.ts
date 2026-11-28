export interface FormRates {
  /** Exact completion percentage in [0, 100], or 0 when visits <= 0. */
  completionRate: number;
  /** Exact bounce percentage in [0, 100], or 0 when visits <= 0. */
  bounceRate: number;
  /** Rounded integer completion percentage for compact displays. */
  completionPercent: number;
  /** Rounded integer bounce percentage (100 - completionPercent when visits > 0). */
  bouncePercent: number;
}

/** Compute clamped completion and bounce percentages from visit and submission counts. */
export function computeFormRates(visits: number, submissions: number): FormRates {
  if (!Number.isFinite(visits) || visits <= 0) {
    return {
      completionRate: 0,
      bounceRate: 0,
      completionPercent: 0,
      bouncePercent: 0,
    };
  }

  const safeSubmissions = Number.isFinite(submissions) ? Math.max(0, submissions) : 0;
  const completionRate = Math.min(100, Math.max(0, (safeSubmissions / visits) * 100));
  const bounceRate = 100 - completionRate;
  const completionPercent = Math.round(completionRate);
  const bouncePercent = 100 - completionPercent;

  return {
    completionRate,
    bounceRate,
    completionPercent,
    bouncePercent,
  };
}
