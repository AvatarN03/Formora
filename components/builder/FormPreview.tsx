"use client";

import { useState } from "react";
import type { Form } from "@prisma/client";
import { ArrowLeft, CheckCircle2, RotateCcw } from "lucide-react";

import type { FormElementInstance } from "@/components/builder/FormElements";
import { FormFieldsRenderer } from "@/components/forms/shared/FormRenderer";
import { validateFormSubmissionValues } from "@/lib/form-validation";

export default function FormPreview({
  form,
  elements,
  onBack,
}: {
  form: Pick<Form, "name" | "description">;
  elements: FormElementInstance[];
  onBack?: () => void;
}) {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [previewPassed, setPreviewPassed] = useState(false);

  const handleFieldChange = (elementId: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [elementId]: value }));
    setPreviewPassed(false);
    if (errors[elementId]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[elementId];
        return next;
      });
    }
  };

  const handleReset = () => {
    setValues({});
    setErrors({});
    setPreviewPassed(false);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const { errors: validationErrors } = validateFormSubmissionValues(
      elements,
      values,
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setPreviewPassed(false);
      return;
    }

    setErrors({});
    setPreviewPassed(true);
  };

  return (
    <section className="mx-auto w-full max-w-2xl rounded-2xl border border-border/70 bg-card p-6 shadow-xs sm:p-8">
      {onBack ? (
        <div className="mb-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to builder
          </button>
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
            Live Preview
          </span>
        </div>
      ) : null}

      <div className="border-b border-border/60 pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {form.name}
        </h1>
        {form.description ? (
          <p className="mt-2 wrap-break-word text-sm leading-relaxed text-muted-foreground">
            {form.description}
          </p>
        ) : null}
      </div>

      {elements.length > 0 ? (
        <form className="mt-6 grid gap-6" onSubmit={handleSubmit}>
          <FormFieldsRenderer
            elements={elements}
            values={values}
            errors={errors}
            onChange={handleFieldChange}
          />
          {previewPassed ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300">
              <span className="inline-flex items-center gap-2 font-medium">
                <CheckCircle2 className="size-4 shrink-0" />
                Preview validation passed (no response is saved in preview mode).
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 font-semibold underline-offset-4 hover:underline"
              >
                <RotateCcw className="size-3" />
                Reset
              </button>
            </div>
          ) : null}
          <button
            type="submit"
            className="mt-2 h-10 cursor-pointer rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-2xs transition-colors hover:bg-primary/90"
          >
            Submit response
          </button>
        </form>
      ) : (
        <div className="mt-6 flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-border/70 bg-background/50 px-5 py-8 text-center">
          <p className="text-sm font-semibold text-foreground">
            This form has no fields yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Return to the builder to add fields and preview your form live.
          </p>
        </div>
      )}
    </section>
  );
}
