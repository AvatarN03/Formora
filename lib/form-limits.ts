/** Maximum total forms (drafts + published) a single user can own. */
export const MAX_FORMS_PER_USER = 20;

/** Maximum concurrently published (live) forms a single user can have. */
export const MAX_PUBLISHED_FORMS_PER_USER = 12;

export function getFormLimitMessage(limit = MAX_FORMS_PER_USER): string {
  return `You've reached the limit of ${limit} forms. Delete an unused form to create a new one.`;
}

export function getPublishedFormLimitMessage(
  limit = MAX_PUBLISHED_FORMS_PER_USER,
): string {
  return `You've reached the limit of ${limit} live forms. Unpublish another form before publishing this one.`;
}

/** Returns whether a user can create or duplicate another form under the total quota. */
export function canCreateForm(
  currentTotalCount: number,
  limit = MAX_FORMS_PER_USER,
): boolean {
  return (
    Number.isFinite(currentTotalCount) &&
    currentTotalCount >= 0 &&
    currentTotalCount < limit
  );
}

/** Throws a user-facing error when creating or duplicating a form would exceed the total quota. */
export function assertCanCreateForm(
  currentTotalCount: number,
  limit = MAX_FORMS_PER_USER,
): void {
  if (!canCreateForm(currentTotalCount, limit)) {
    throw new Error(getFormLimitMessage(limit));
  }
}

/**
 * Returns whether a form can be published under the live-form quota.
 * Re-publishing an already-live (published and non-expired) form is allowed so edits
 * can still be pushed, whereas expired forms re-entering live status count against the cap.
 */
export function canPublishForm(
  currentPublishedCount: number,
  isAlreadyLive = false,
  limit = MAX_PUBLISHED_FORMS_PER_USER,
): boolean {
  if (isAlreadyLive) {
    return true;
  }

  return (
    Number.isFinite(currentPublishedCount) &&
    currentPublishedCount >= 0 &&
    currentPublishedCount < limit
  );
}

/** Throws a user-facing error when publishing a draft or expired form would exceed the live-form quota. */
export function assertCanPublishForm(
  currentPublishedCount: number,
  isAlreadyLive = false,
  limit = MAX_PUBLISHED_FORMS_PER_USER,
): void {
  if (!canPublishForm(currentPublishedCount, isAlreadyLive, limit)) {
    throw new Error(getPublishedFormLimitMessage(limit));
  }
}

const DUPLICATE_SUFFIX_REGEX = /\s+\(Copy(?:\s+\d+)?\)$/i;

/**
 * Generates a duplicate form name without stacking `(Copy)` suffixes
 * and clamps the base name so the final title never exceeds `maxLength`.
 */
export function buildDuplicateFormName(
  sourceName: string,
  suffixNumber: number | null,
  maxLength = 35,
): string {
  const cleanedSource =
    sourceName.trim().replace(DUPLICATE_SUFFIX_REGEX, "").trimEnd() || "Form";
  const suffixLabel =
    suffixNumber === null ? " (Copy)" : ` (Copy ${suffixNumber})`;
  const maxBaseLength = Math.max(1, maxLength - suffixLabel.length);
  const baseName = cleanedSource.slice(0, maxBaseLength).trimEnd() || "Form";
  return `${baseName}${suffixLabel}`.slice(0, maxLength);
}
