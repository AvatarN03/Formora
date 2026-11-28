import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { validateContent, validateSubmission } from "../lib/form-validation.ts";
import {
  FORM_DESCRIPTION_MAX_LENGTH,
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
});
