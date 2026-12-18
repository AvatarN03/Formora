import type { Metadata } from "next";

export const BRAND_NAME = "Formora";
export const DEFAULT_TITLE = `${BRAND_NAME} | Drag and Drop Form Builder`;
export const TITLE_TEMPLATE = `%s | ${BRAND_NAME}`;
export const DEFAULT_DESCRIPTION =
  "Build beautiful forms with an intuitive drag-and-drop interface. Create custom form layouts effortlessly.";

export const NO_INDEX_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
};

const DEFAULT_MAX_WORDS = 10;
const DEFAULT_MAX_CHARS = 40;

/**
 * Collapses whitespace and truncates a form title by word count and character budget
 * so browser tabs and shared link previews stay readable alongside `| Formora`.
 */
export function truncateFormTitle(
  rawTitle: string,
  maxWords = DEFAULT_MAX_WORDS,
  maxChars = DEFAULT_MAX_CHARS,
): string {
  const words = rawTitle.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return "";
  }

  let selected = words.slice(0, maxWords).join(" ");
  let wasTruncated = words.length > maxWords;

  if (selected.length > maxChars) {
    wasTruncated = true;
    const clipped = selected.slice(0, maxChars);
    const lastSpace = clipped.lastIndexOf(" ");
    selected = (lastSpace > 0 ? clipped.slice(0, lastSpace) : clipped).trimEnd();
  }

  return wasTruncated ? `${selected}...` : selected;
}

/**
 * Formats a form-scoped title for Next.js `title.template` (`%s | Formora`).
 */
export function formatFormPageTitle(
  formName: string,
  section?: "Builder" | "Preview" | "Responses" | "Expired",
): string {
  const shortened = truncateFormTitle(
    formName,
    DEFAULT_MAX_WORDS,
    section ? 34 : DEFAULT_MAX_CHARS,
  );

  if (!shortened) {
    return section ?? BRAND_NAME;
  }

  return section ? `${shortened} · ${section}` : shortened;
}
