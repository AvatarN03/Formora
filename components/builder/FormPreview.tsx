"use client";

import type { Form } from "@prisma/client";
import { ArrowLeft } from "lucide-react";

import type { FormElementInstance } from "@/components/builder/FormElements";
import { FormFieldsRenderer } from "@/components/forms/shared/FormRenderer";

export default function FormPreview({
  form,
  elements,
  onBack,
}: {
  form: Pick<Form, "name" | "description">;
  elements: FormElementInstance[];
  onBack?: () => void;
}) {
  return (
    <section className="mx-auto w-full max-w-2xl rounded-2xl border border-border/70 bg-card p-6 shadow-xs sm:p-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to builder
          </button>
        ) : (
          <span />
        )}
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
          Live Preview
        </span>
      </div>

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
        <form
          className="mt-6 grid gap-6"
          onSubmit={(event) => event.preventDefault()}
        >
          <FormFieldsRenderer elements={elements} />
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
