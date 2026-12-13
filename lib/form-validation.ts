export const supportedElementTypes = new Set([
  "TextField",
  "TextArea",
  "EmailField",
  "PhoneField",
  "URLField",
  "RatingField",
  "H1",
  "H2",
  "Paragraph",
  "Label",
  "Separator",
  "Spacer",
  "DatePicker",
  "Select",
  "NumberField",
  "Checkbox",
  "Radio",
] as const);

export type SupportedElementType =
  | "TextField"
  | "TextArea"
  | "EmailField"
  | "PhoneField"
  | "URLField"
  | "RatingField"
  | "H1"
  | "H2"
  | "Paragraph"
  | "Label"
  | "Separator"
  | "Spacer"
  | "DatePicker"
  | "Select"
  | "NumberField"
  | "Checkbox"
  | "Radio";

export type ParsedFormElement = {
  id: string;
  type: SupportedElementType;
  extraAttributes?: Record<string, unknown>;
};

export const interactiveElementTypes = new Set([
  "TextField",
  "TextArea",
  "EmailField",
  "PhoneField",
  "URLField",
  "RatingField",
  "DatePicker",
  "Select",
  "NumberField",
  "Checkbox",
  "Radio",
]);

export const MAX_FORM_CONTENT_LENGTH = 500_000;
export const MAX_FORM_ELEMENTS = 200;
export const MAX_REGEX_PATTERN_LENGTH = 256;
export const MAX_SUBMISSION_PAYLOAD_LENGTH = 100_000;

const shareURLPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function parseFormId(id: string): number {
  const formId = Number(id);
  if (!Number.isSafeInteger(formId) || formId <= 0) {
    throw new Error("Form not found");
  }
  return formId;
}

export function validateShareURL(shareURL: string): void {
  if (typeof shareURL !== "string" || !shareURLPattern.test(shareURL)) {
    throw new Error("Invalid form link");
  }
}

export function createUniqueId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

const nestedQuantifierPattern =
  /\((?:[^()\\]|\\.)*[+*](?:[^()\\]|\\.)*\)\s*(?:[+*]|\{\s*\d)/;
const quantifiedAlternationPattern =
  /\((?:[^()\\]|\\.)*\|(?:[^()\\]|\\.)*\)\s*(?:[+*]|\{\s*\d)/;

export function isSafeRegexPattern(pattern: string): {
  valid: boolean;
  reason?: string;
} {
  if (pattern.length > MAX_REGEX_PATTERN_LENGTH) {
    return {
      valid: false,
      reason: `Regex pattern must be ${MAX_REGEX_PATTERN_LENGTH} characters or less`,
    };
  }

  if (
    nestedQuantifierPattern.test(pattern) ||
    quantifiedAlternationPattern.test(pattern)
  ) {
    return {
      valid: false,
      reason: "Regex pattern contains nested quantifiers or repeated alternations that may be unsafe",
    };
  }

  try {
    new RegExp(pattern);
    return { valid: true };
  } catch {
    return { valid: false, reason: "Invalid regex pattern" };
  }
}

export function isValidCalendarDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function validateElementAttributes(type: string, extraAttributes: unknown) {
  if (extraAttributes === undefined) return;
  if (
    !extraAttributes ||
    typeof extraAttributes !== "object" ||
    Array.isArray(extraAttributes)
  ) {
    throw new Error("Invalid element attributes");
  }

  const attributes = extraAttributes as Record<string, unknown>;

  if (type === "TextField" || type === "TextArea") {
    const rawMin = attributes.minLength;
    const rawMax = attributes.maxLength;
    const hasMin = rawMin !== "" && rawMin !== undefined && rawMin !== null;
    const hasMax = rawMax !== "" && rawMax !== undefined && rawMax !== null;
    const minLen = hasMin ? Number(rawMin) : Number.NaN;
    const maxLen = hasMax ? Number(rawMax) : Number.NaN;
    if (hasMin && (!Number.isInteger(minLen) || minLen < 0)) {
      throw new Error("Minimum length must be a non-negative integer");
    }
    if (hasMax && (!Number.isInteger(maxLen) || maxLen < 0)) {
      throw new Error("Maximum length must be a non-negative integer");
    }
    if (
      Number.isFinite(minLen) &&
      minLen > 0 &&
      Number.isFinite(maxLen) &&
      maxLen > 0 &&
      minLen > maxLen
    ) {
      throw new Error("Minimum length cannot exceed maximum length");
    }
  }

  if (
    type === "TextField" &&
    typeof attributes.pattern === "string" &&
    attributes.pattern.trim()
  ) {
    const regexCheck = isSafeRegexPattern(attributes.pattern);
    if (!regexCheck.valid) {
      throw new Error(regexCheck.reason ?? "Invalid regex pattern");
    }
  }

  if (type === "NumberField") {
    const min =
      attributes.min !== "" && attributes.min !== undefined
        ? Number(attributes.min)
        : Number.NaN;
    const max =
      attributes.max !== "" && attributes.max !== undefined
        ? Number(attributes.max)
        : Number.NaN;
    if (Number.isFinite(min) && Number.isFinite(max) && min > max) {
      throw new Error("Minimum value cannot exceed maximum value");
    }
  }

  if (type === "DatePicker") {
    const minDate =
      typeof attributes.minDate === "string" ? attributes.minDate.trim() : "";
    const maxDate =
      typeof attributes.maxDate === "string" ? attributes.maxDate.trim() : "";
    if (minDate && !isValidCalendarDate(minDate)) {
      throw new Error("Minimum date must use YYYY-MM-DD format");
    }
    if (maxDate && !isValidCalendarDate(maxDate)) {
      throw new Error("Maximum date must use YYYY-MM-DD format");
    }
    if (minDate && maxDate && minDate > maxDate) {
      throw new Error("Minimum date cannot be after maximum date");
    }
  }

  if (type === "Select" || type === "Radio" || type === "Checkbox") {
    const rawOptions = attributes.options;
    if (rawOptions !== undefined) {
      if (!Array.isArray(rawOptions) || rawOptions.some((opt) => typeof opt !== "string")) {
        throw new Error("Field options must be text values");
      }
      const trimmed = rawOptions.map((opt) => (opt as string).trim());
      if (trimmed.some((opt) => !opt)) {
        throw new Error("Field options cannot be blank");
      }
      if (new Set(trimmed).size !== trimmed.length) {
        throw new Error("Field options must be unique");
      }
      if ((type === "Select" || type === "Radio") && trimmed.length === 0) {
        throw new Error("Select and Radio fields require at least one option");
      }
    } else if (type === "Select" || type === "Radio") {
      throw new Error("Select and Radio fields require at least one option");
    }
  }
}

export function parseFormElements(content: string): ParsedFormElement[] {
  if (typeof content !== "string" || content.length > MAX_FORM_CONTENT_LENGTH) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(content);
    if (!Array.isArray(parsed)) return [];

    const seenIds = new Set<string>();
    const result: ParsedFormElement[] = [];

    for (const element of parsed) {
      if (!element || typeof element !== "object" || Array.isArray(element)) {
        continue;
      }

      const candidate = element as Record<string, unknown>;
      if (
        typeof candidate.id !== "string" ||
        !candidate.id.trim() ||
        seenIds.has(candidate.id) ||
        typeof candidate.type !== "string" ||
        !supportedElementTypes.has(candidate.type as SupportedElementType)
      ) {
        continue;
      }

      seenIds.add(candidate.id);
      const extraAttributes =
        candidate.extraAttributes &&
        typeof candidate.extraAttributes === "object" &&
        !Array.isArray(candidate.extraAttributes)
          ? (candidate.extraAttributes as Record<string, unknown>)
          : undefined;

      result.push({
        id: candidate.id,
        type: candidate.type as SupportedElementType,
        ...(extraAttributes ? { extraAttributes } : {}),
      });

      if (result.length >= MAX_FORM_ELEMENTS) break;
    }

    return result;
  } catch {
    return [];
  }
}

export function validateContent(content: string, requireElements = false) {
  if (typeof content !== "string" || content.length > MAX_FORM_CONTENT_LENGTH) {
    throw new Error("Form content is too large");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error(
      requireElements
        ? "Add at least one valid element before publishing"
        : "Invalid form content",
    );
  }

  if (
    !Array.isArray(parsed) ||
    parsed.length > MAX_FORM_ELEMENTS ||
    (requireElements && parsed.length === 0)
  ) {
    throw new Error(
      requireElements
        ? "Add at least one valid element before publishing"
        : parsed && Array.isArray(parsed) && parsed.length > MAX_FORM_ELEMENTS
          ? `Forms can contain at most ${MAX_FORM_ELEMENTS} elements`
          : "Invalid form content",
    );
  }

  const ids = new Set<string>();
  for (const element of parsed) {
    if (!element || typeof element !== "object" || Array.isArray(element)) {
      throw new Error(
        requireElements
          ? "Add at least one valid element before publishing"
          : "Invalid form element",
      );
    }

    const candidate = element as Record<string, unknown>;
    if (
      typeof candidate.id !== "string" ||
      !candidate.id.trim() ||
      ids.has(candidate.id) ||
      typeof candidate.type !== "string" ||
      !supportedElementTypes.has(candidate.type as SupportedElementType)
    ) {
      throw new Error(
        requireElements
          ? "Add at least one valid element before publishing"
          : "Invalid form element",
      );
    }

    if (requireElements) {
      validateElementAttributes(candidate.type, candidate.extraAttributes);
    }

    ids.add(candidate.id);
  }

  return parsed;
}

function getElementOptions(element: {
  extraAttributes?: Record<string, unknown>;
}) {
  const attributes = element.extraAttributes;
  if (!attributes || typeof attributes !== "object") return [];

  const options = attributes.options;
  return Array.isArray(options)
    ? options
        .filter((option): option is string => typeof option === "string")
        .map((option) => option.trim())
        .filter(Boolean)
    : [];
}

function isMissingSubmissionValue(value: unknown) {
  return (
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "") ||
    (typeof value === "boolean" && !value) ||
    (Array.isArray(value) && value.length === 0)
  );
}

export function validateFormSubmissionValues(
  elements: ReadonlyArray<{
    id: string;
    type: string;
    extraAttributes?: Record<string, unknown>;
  }>,
  payload: Record<string, unknown>,
): {
  errors: Record<string, string>;
  normalized: Record<string, unknown>;
} {
  const errors: Record<string, string> = {};
  const normalized: Record<string, unknown> = {};

  for (const element of elements) {
    const id = typeof element.id === "string" ? element.id : "";
    const type = typeof element.type === "string" ? element.type : "";
    if (!id || !interactiveElementTypes.has(type)) continue;

    const attributes =
      element.extraAttributes && typeof element.extraAttributes === "object"
        ? element.extraAttributes
        : {};
    const required = attributes.required === true;
    const value = payload[id];

    if (required && isMissingSubmissionValue(value)) {
      if (type === "Checkbox" && getElementOptions(element).length > 0) {
        errors[id] = "Please select at least one option";
      } else {
        errors[id] = "Please complete all required fields";
      }
      continue;
    }

    if (
      value === undefined ||
      value === null ||
      (typeof value === "string" && value.trim() === "") ||
      (Array.isArray(value) && value.length === 0) ||
      (type === "Checkbox" && getElementOptions(element).length === 0 && value === false)
    ) {
      continue;
    }

    switch (type) {
      case "TextField":
      case "TextArea": {
        if (typeof value !== "string" || value.length > 10_000) {
          errors[id] = "Invalid text field value";
          break;
        }
        const minLen = Number(attributes.minLength);
        const maxLen = Number(attributes.maxLength);
        if (Number.isFinite(minLen) && minLen > 0 && value.length < minLen) {
          errors[id] = `Value must be at least ${minLen} characters`;
          break;
        }
        if (Number.isFinite(maxLen) && maxLen > 0 && value.length > maxLen) {
          errors[id] = `Value must be at most ${maxLen} characters`;
          break;
        }
        if (
          type === "TextField" &&
          typeof attributes.pattern === "string" &&
          attributes.pattern.trim()
        ) {
          const regexCheck = isSafeRegexPattern(attributes.pattern);
          if (regexCheck.valid && !new RegExp(attributes.pattern).test(value)) {
            errors[id] = "Value does not match the required pattern";
            break;
          }
        }
        normalized[id] = value;
        break;
      }
      case "EmailField":
        if (
          typeof value !== "string" ||
          value.length > 320 ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
        ) {
          errors[id] = "Invalid email address";
          break;
        }
        normalized[id] = value.trim();
        break;
      case "PhoneField":
        if (
          typeof value !== "string" ||
          !/^[+\d\s().-]{7,20}$/.test(value.trim())
        ) {
          errors[id] = "Invalid phone number";
          break;
        }
        normalized[id] = value.trim();
        break;
      case "URLField": {
        if (typeof value !== "string" || value.length > 2048) {
          errors[id] = "Invalid URL";
          break;
        }
        try {
          const parsed = new URL(value.trim());
          if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            errors[id] = "Invalid URL";
            break;
          }
        } catch {
          errors[id] = "Invalid URL";
          break;
        }
        normalized[id] = value.trim();
        break;
      }
      case "RatingField": {
        const maxRating = Math.min(
          10,
          Math.max(3, Number(attributes.maxRating ?? 5) || 5),
        );
        const rating = Number(value);
        if (
          typeof value !== "string" ||
          !Number.isInteger(rating) ||
          rating < 1 ||
          rating > maxRating
        ) {
          errors[id] = "Invalid rating value";
          break;
        }
        normalized[id] = String(rating);
        break;
      }
      case "NumberField": {
        if (typeof value !== "string" || value.length > 100) {
          errors[id] = "Invalid number field value";
          break;
        }
        const trimmedNumber = value.trim();
        const numericValue = Number(trimmedNumber);
        if (
          !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmedNumber) ||
          !Number.isFinite(numericValue)
        ) {
          errors[id] = "Invalid number field value";
          break;
        }
        const min =
          attributes.min !== "" && attributes.min !== undefined
            ? Number(attributes.min)
            : Number.NaN;
        const max =
          attributes.max !== "" && attributes.max !== undefined
            ? Number(attributes.max)
            : Number.NaN;
        if (Number.isFinite(min) && numericValue < min) {
          errors[id] = `Value must be at least ${min}`;
          break;
        }
        if (Number.isFinite(max) && numericValue > max) {
          errors[id] = `Value must be at most ${max}`;
          break;
        }
        normalized[id] = trimmedNumber;
        break;
      }
      case "DatePicker": {
        if (typeof value !== "string" || !isValidCalendarDate(value)) {
          errors[id] = "Invalid date field value";
          break;
        }
        const minDate =
          typeof attributes.minDate === "string"
            ? attributes.minDate.trim()
            : "";
        const maxDate =
          typeof attributes.maxDate === "string"
            ? attributes.maxDate.trim()
            : "";
        if (minDate && isValidCalendarDate(minDate) && value < minDate) {
          errors[id] = `Date must be on or after ${minDate}`;
          break;
        }
        if (maxDate && isValidCalendarDate(maxDate) && value > maxDate) {
          errors[id] = `Date must be on or before ${maxDate}`;
          break;
        }
        normalized[id] = value;
        break;
      }
      case "Select":
      case "Radio": {
        const options = getElementOptions(element);
        const normalizedValue = typeof value === "string" ? value.trim() : "";
        if (!normalizedValue || !options.includes(normalizedValue)) {
          errors[id] = "Invalid option selected";
          break;
        }
        normalized[id] = normalizedValue;
        break;
      }
      case "Checkbox": {
        const options = getElementOptions(element);
        if (options.length > 0) {
          const normalizedValues = Array.isArray(value)
            ? value.map((option) =>
                typeof option === "string" ? option.trim() : option,
              )
            : [];
          if (
            !Array.isArray(value) ||
            value.length > options.length ||
            value.some(
              (option) =>
                typeof option !== "string" ||
                !options.includes(option.trim()),
            ) ||
            new Set(normalizedValues).size !== normalizedValues.length
          ) {
            errors[id] = "Invalid checkbox selection";
            break;
          }
          normalized[id] = normalizedValues;
        } else {
          if (typeof value !== "boolean") {
            errors[id] = "Invalid checkbox value";
            break;
          }
          normalized[id] = value;
        }
        break;
      }
    }
  }

  return { errors, normalized };
}

export function validateSubmission(formContent: string, submissionContent: string) {
  if (
    typeof submissionContent !== "string" ||
    submissionContent.length > MAX_SUBMISSION_PAYLOAD_LENGTH
  ) {
    throw new Error("Submission is too large");
  }

  const savedElements = validateContent(formContent, true) as Array<{
    id: string;
    type: string;
    extraAttributes?: Record<string, unknown>;
  }>;
  let submitted: unknown;

  try {
    submitted = JSON.parse(submissionContent);
  } catch {
    throw new Error("Invalid submission data");
  }

  if (!submitted || typeof submitted !== "object" || Array.isArray(submitted)) {
    throw new Error("Invalid submission data");
  }

  const payload = submitted as Record<string, unknown>;
  const elementById = new Map<string, { id: string; type: string }>();

  for (const element of savedElements) {
    if (typeof element.id !== "string") continue;
    elementById.set(element.id, element);
  }

  for (const key of Object.keys(payload)) {
    const element = elementById.get(key);
    if (
      !element ||
      typeof element.type !== "string" ||
      !interactiveElementTypes.has(element.type)
    ) {
      throw new Error("Submission contains an unknown field");
    }
  }

  const { errors, normalized } = validateFormSubmissionValues(
    savedElements,
    payload,
  );
  const firstError = Object.values(errors)[0];
  if (firstError) {
    throw new Error(firstError);
  }

  return JSON.stringify(normalized);
}
