import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  MAX_FORM_CONTENT_LENGTH,
  isSafeRegexPattern,
  parseFormElements,
  parseFormId,
  validateContent,
  validateFormSubmissionValues,
  validateShareURL,
  validateSubmission,
} from "../lib/form-validation.ts";
import {
  FORM_DESCRIPTION_MAX_LENGTH,
  FORM_NAME_MAX_LENGTH,
  formDescriptionSchema,
  formSchema,
} from "../schemas/form.ts";

describe("validateContent", () => {
  it("rejects empty arrays when requireElements is true", () => {
    assert.throws(() => validateContent("[]", true), /Add at least one valid element/);
  });

  it("rejects duplicate field IDs", () => {
    const content = JSON.stringify([
      { id: "f1", type: "TextField" },
      { id: "f1", type: "EmailField" },
    ]);
    assert.throws(() => validateContent(content, true), /Add at least one valid element/);
  });

  it("rejects oversized payloads, inverted bounds, and unsafe regexes on publish", () => {
    assert.throws(
      () => validateContent("x".repeat(MAX_FORM_CONTENT_LENGTH + 1), false),
      /too large/,
    );

    const invertedLen = JSON.stringify([
      { id: "f1", type: "TextField", extraAttributes: { minLength: "10", maxLength: "5" } },
    ]);
    assert.throws(() => validateContent(invertedLen, true), /Minimum length/);

    const badRegex = JSON.stringify([
      { id: "f1", type: "TextField", extraAttributes: { pattern: "(a+)+" } },
    ]);
    assert.throws(() => validateContent(badRegex, true), /nested quantifiers/);

    const badDates = JSON.stringify([
      { id: "d1", type: "DatePicker", extraAttributes: { minDate: "2026-12-31", maxDate: "2026-01-01" } },
    ]);
    assert.throws(() => validateContent(badDates, true), /Minimum date/);

    const dupOptions = JSON.stringify([
      { id: "s1", type: "Select", extraAttributes: { options: ["Yes", " Yes "] } },
    ]);
    assert.throws(() => validateContent(dupOptions, true), /must be unique/);

    const blankOption = JSON.stringify([
      { id: "r1", type: "Radio", extraAttributes: { options: ["Yes", "   "] } },
    ]);
    assert.throws(() => validateContent(blankOption, true), /cannot be blank/);

    const emptySelect = JSON.stringify([
      { id: "s2", type: "Select", extraAttributes: { options: [] } },
    ]);
    assert.throws(() => validateContent(emptySelect, true), /at least one option/);

    const missingRadioOptions = JSON.stringify([
      { id: "r2", type: "Radio", extraAttributes: {} },
    ]);
    assert.throws(() => validateContent(missingRadioOptions, true), /at least one option/);
  });
});

describe("parseFormElements", () => {
  it("filters unsupported types, deduplicates IDs, and handles malformed JSON", () => {
    assert.deepEqual(parseFormElements("{bad json"), []);

    const parsed = parseFormElements(
      JSON.stringify([
        { id: "f1", type: "TextField", extraAttributes: { label: "Name" } },
        { id: "f1", type: "EmailField" },
        { id: "f2", type: "UnknownWidget" },
        { id: "f3", type: "EmailField" },
      ]),
    );
    assert.deepEqual(parsed, [
      { id: "f1", type: "TextField", extraAttributes: { label: "Name" } },
      { id: "f3", type: "EmailField" },
    ]);
  });
});

describe("validateSubmission", () => {
  it("validates required fields and new field types", () => {
    const formContent = JSON.stringify([
      { id: "email", type: "EmailField", extraAttributes: { required: true } },
      { id: "phone", type: "PhoneField", extraAttributes: { required: false } },
      { id: "url", type: "URLField", extraAttributes: { required: false } },
      { id: "rating", type: "RatingField", extraAttributes: { maxRating: "5" } },
      { id: "notes", type: "TextArea", extraAttributes: { minLength: "3", maxLength: "20" } },
    ]);

    const valid = validateSubmission(
      formContent,
      JSON.stringify({
        email: " user@example.com ",
        phone: "+1 (555) 123-4567",
        url: "https://formora.app",
        rating: "4",
        notes: "Great product",
      }),
    );

    assert.deepEqual(JSON.parse(valid), {
      email: "user@example.com",
      phone: "+1 (555) 123-4567",
      url: "https://formora.app",
      rating: "4",
      notes: "Great product",
    });

    assert.throws(
      () => validateSubmission(formContent, JSON.stringify({ email: "not-an-email" })),
      /Invalid email address/,
    );
    assert.throws(
      () => validateSubmission(formContent, JSON.stringify({ email: "a@b.com", url: "javascript:alert(1)" })),
      /Invalid URL/,
    );
    assert.throws(
      () => validateSubmission(formContent, JSON.stringify({ email: "a@b.com", rating: "9" })),
      /Invalid rating value/,
    );
    assert.throws(
      () => validateSubmission(formContent, JSON.stringify({ email: "a@b.com", notes: "hi" })),
      /at least 3 characters/,
    );
  });

  it("enforces number bounds, date bounds, and regex patterns", () => {
    const formContent = JSON.stringify([
      { id: "code", type: "TextField", extraAttributes: { pattern: "^[A-Z]{2}-\\d{3}$" } },
      { id: "age", type: "NumberField", extraAttributes: { min: "18", max: "99" } },
      { id: "dob", type: "DatePicker", extraAttributes: { minDate: "2020-01-01", maxDate: "2026-12-31" } },
    ]);

    assert.throws(
      () => validateSubmission(formContent, JSON.stringify({ code: "bad" })),
      /required pattern/,
    );
    assert.throws(
      () => validateSubmission(formContent, JSON.stringify({ age: "12" })),
      /at least 18/,
    );
    assert.throws(
      () => validateSubmission(formContent, JSON.stringify({ dob: "2019-12-31" })),
      /on or after 2020-01-01/,
    );
  });

  it("rejects whitespace-only required values and skips empty optional checkbox state", () => {
    const elements = parseFormElements(
      JSON.stringify([
        { id: "name", type: "TextField", extraAttributes: { required: true } },
        { id: "agree", type: "Checkbox", extraAttributes: { required: false } },
        { id: "tags", type: "Checkbox", extraAttributes: { required: false, options: ["A", "B"] } },
      ]),
    );

    const missing = validateFormSubmissionValues(elements, { name: "   " });
    assert.equal(Boolean(missing.errors.name), true);

    const optionalUnchecked = validateFormSubmissionValues(elements, {
      name: "Alice",
      agree: false,
      tags: [],
    });
    assert.deepEqual(optionalUnchecked.errors, {});
    assert.deepEqual(optionalUnchecked.normalized, { name: "Alice" });
  });
});

describe("formSchema description limit", () => {
  it("allows empty or omitted description and enforces max length", () => {
    assert.equal(formSchema.safeParse({ name: "Feedback" }).success, true);
    assert.equal(formSchema.safeParse({ name: "Feedback", description: "" }).success, true);

    const exact = "a".repeat(FORM_DESCRIPTION_MAX_LENGTH);
    assert.equal(formSchema.safeParse({ name: "Feedback", description: exact }).success, true);

    const tooLong = "a".repeat(FORM_DESCRIPTION_MAX_LENGTH + 1);
    const result = formSchema.safeParse({ name: "Feedback", description: tooLong });
    assert.equal(result.success, false);
    assert.equal(formDescriptionSchema.safeParse(tooLong).success, false);
  });

  it("enforces max length on form name", () => {
    const exact = "a".repeat(FORM_NAME_MAX_LENGTH);
    assert.equal(formSchema.safeParse({ name: exact }).success, true);

    const tooLong = "a".repeat(FORM_NAME_MAX_LENGTH + 1);
    assert.equal(formSchema.safeParse({ name: tooLong }).success, false);
  });
});

describe("hardened validation edge cases", () => {
  it("rejects quantified alternation ReDoS patterns and non-integer text length bounds", () => {
    assert.equal(isSafeRegexPattern("(a|aa)+").valid, false);
    assert.equal(isSafeRegexPattern("^[A-Z]{2}-\\d{3}$").valid, true);

    assert.throws(
      () =>
        validateContent(
          JSON.stringify([
            {
              id: "bio",
              type: "TextField",
              extraAttributes: { minLength: -1 },
            },
          ]),
          true,
        ),
      /non-negative integer/,
    );
  });

  it("rejects non-decimal NumberField formats like hex or binary literals", () => {
    const formContent = JSON.stringify([
      { id: "qty", type: "NumberField", extraAttributes: { min: "0", max: "100" } },
    ]);

    assert.throws(
      () => validateSubmission(formContent, JSON.stringify({ qty: "0x10" })),
      /Invalid number field value/,
    );
    assert.throws(
      () => validateSubmission(formContent, JSON.stringify({ qty: "0b101" })),
      /Invalid number field value/,
    );
    assert.equal(
      validateSubmission(formContent, JSON.stringify({ qty: " 42.5 " })),
      JSON.stringify({ qty: "42.5" }),
    );
  });
});

describe("parseFormId & validateShareURL", () => {
  it("parses positive safe integers and rejects invalid IDs", () => {
    assert.equal(parseFormId("42"), 42);
    assert.throws(() => parseFormId("0"), /Form not found/);
    assert.throws(() => parseFormId("-1"), /Form not found/);
    assert.throws(() => parseFormId("1.5"), /Form not found/);
    assert.throws(() => parseFormId("abc"), /Form not found/);
  });

  it("validates UUID v1-v5 share links", () => {
    assert.doesNotThrow(() =>
      validateShareURL("550e8400-e29b-41d4-a716-446655440000"),
    );
    assert.throws(() => validateShareURL("not-a-uuid"), /Invalid form link/);
  });
});
