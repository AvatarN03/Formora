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
]);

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

const maxSubmissionPayloadLength = 100_000;

export function validateContent(content: string, requireElements = false) {
  try {
    const parsed: unknown = JSON.parse(content);
    if (!Array.isArray(parsed) || (requireElements && parsed.length === 0)) {
      throw new Error("Invalid form content");
    }

    const ids = new Set<string>();
    for (const element of parsed) {
      if (!element || typeof element !== "object") {
        throw new Error("Invalid form element");
      }

      const candidate = element as Record<string, unknown>;
      if (
        typeof candidate.id !== "string" ||
        !candidate.id.trim() ||
        ids.has(candidate.id) ||
        typeof candidate.type !== "string" ||
        !supportedElementTypes.has(candidate.type)
      ) {
        throw new Error("Invalid form element");
      }

      ids.add(candidate.id);
    }

    return parsed;
  } catch {
    throw new Error(
      requireElements
        ? "Add at least one valid element before publishing"
        : "Invalid form content",
    );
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

function getElementOptions(element: Record<string, unknown>) {
  const attributes = element.extraAttributes;
  if (!attributes || typeof attributes !== "object") return [];

  const options = (attributes as Record<string, unknown>).options;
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

export function validateSubmission(formContent: string, submissionContent: string) {
  if (
    typeof submissionContent !== "string" ||
    submissionContent.length > maxSubmissionPayloadLength
  ) {
    throw new Error("Submission is too large");
  }

  const savedElements = validateContent(formContent, true) as Array<Record<string, unknown>>;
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
  const elementById = new Map<string, Record<string, unknown>>();

  for (const element of savedElements) {
    if (typeof element.id !== "string") continue;
    if (elementById.has(element.id)) {
      throw new Error("The published form contains duplicate field IDs");
    }
    elementById.set(element.id, element);
  }

  for (const key of Object.keys(payload)) {
    const element = elementById.get(key);
    if (!element || typeof element.type !== "string" || !interactiveElementTypes.has(element.type)) {
      throw new Error("Submission contains an unknown field");
    }
  }

  const normalized: Record<string, unknown> = {};

  for (const element of savedElements) {
    const id = typeof element.id === "string" ? element.id : "";
    const type = typeof element.type === "string" ? element.type : "";
    if (!id || !interactiveElementTypes.has(type)) continue;

    const attributes =
      element.extraAttributes && typeof element.extraAttributes === "object"
        ? (element.extraAttributes as Record<string, unknown>)
        : {};
    const required = attributes.required === true;
    const value = payload[id];

    if (required && isMissingSubmissionValue(value)) {
      throw new Error("Please complete all required fields");
    }
    if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
      continue;
    }

    switch (type) {
      case "TextField":
      case "TextArea": {
        if (typeof value !== "string" || value.length > 10_000) {
          throw new Error("Invalid text field value");
        }
        const minLen = Number(attributes.minLength);
        const maxLen = Number(attributes.maxLength);
        if (Number.isFinite(minLen) && minLen > 0 && value.length < minLen) {
          throw new Error(`Value must be at least ${minLen} characters`);
        }
        if (Number.isFinite(maxLen) && maxLen > 0 && value.length > maxLen) {
          throw new Error(`Value must be at most ${maxLen} characters`);
        }
        if (type === "TextField" && typeof attributes.pattern === "string" && attributes.pattern.trim()) {
          try {
            if (!new RegExp(attributes.pattern).test(value)) {
              throw new Error("Value does not match the required pattern");
            }
          } catch (error) {
            if (error instanceof Error && error.message === "Value does not match the required pattern") {
              throw error;
            }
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
          throw new Error("Invalid email address");
        }
        normalized[id] = value.trim();
        break;
      case "PhoneField":
        if (
          typeof value !== "string" ||
          !/^[+\d\s().-]{7,20}$/.test(value.trim())
        ) {
          throw new Error("Invalid phone number");
        }
        normalized[id] = value.trim();
        break;
      case "URLField": {
        if (typeof value !== "string" || value.length > 2048) {
          throw new Error("Invalid URL");
        }
        try {
          const parsed = new URL(value.trim());
          if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            throw new Error("Invalid URL");
          }
        } catch {
          throw new Error("Invalid URL");
        }
        normalized[id] = value.trim();
        break;
      }
      case "RatingField": {
        const maxRating = Math.min(10, Math.max(3, Number(attributes.maxRating ?? 5) || 5));
        const rating = Number(value);
        if (
          typeof value !== "string" ||
          !Number.isInteger(rating) ||
          rating < 1 ||
          rating > maxRating
        ) {
          throw new Error("Invalid rating value");
        }
        normalized[id] = String(rating);
        break;
      }
      case "NumberField": {
        const numericValue = Number(value);
        if (
          typeof value !== "string" ||
          value.length > 100 ||
          !Number.isFinite(numericValue)
        ) {
          throw new Error("Invalid number field value");
        }
        const min = attributes.min !== "" && attributes.min !== undefined ? Number(attributes.min) : Number.NaN;
        const max = attributes.max !== "" && attributes.max !== undefined ? Number(attributes.max) : Number.NaN;
        if (Number.isFinite(min) && numericValue < min) {
          throw new Error(`Value must be at least ${min}`);
        }
        if (Number.isFinite(max) && numericValue > max) {
          throw new Error(`Value must be at most ${max}`);
        }
        normalized[id] = value;
        break;
      }
      case "DatePicker": {
        if (
          typeof value !== "string" ||
          !isValidCalendarDate(value)
        ) {
          throw new Error("Invalid date field value");
        }
        const minDate = typeof attributes.minDate === "string" ? attributes.minDate.trim() : "";
        const maxDate = typeof attributes.maxDate === "string" ? attributes.maxDate.trim() : "";
        if (minDate && value < minDate) {
          throw new Error(`Date must be on or after ${minDate}`);
        }
        if (maxDate && value > maxDate) {
          throw new Error(`Date must be on or before ${maxDate}`);
        }
        normalized[id] = value;
        break;
      }
      case "Select":
      case "Radio": {
        const options = getElementOptions(element);
        const normalizedValue = typeof value === "string" ? value.trim() : "";
        if (!normalizedValue || !options.includes(normalizedValue)) {
          throw new Error("Invalid option selected");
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
            throw new Error("Invalid checkbox selection");
          }
          normalized[id] = normalizedValues;
        } else {
          if (typeof value !== "boolean") {
            throw new Error("Invalid checkbox value");
          }
          normalized[id] = value;
        }
        break;
      }
    }
  }

  return JSON.stringify(normalized);
}
