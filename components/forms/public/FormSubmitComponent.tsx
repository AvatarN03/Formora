"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Loader2 } from "lucide-react";
import { getSubmissionStatus, submitForm } from "@/actions/form";
import type { FormElementInstance } from "@/components/builder/FormElements";
import { ThemeToggle } from "@/components/custom/theme-toggle";
import { ThemeLogo } from "@/components/custom/theme-logo";
import { FormFieldsRenderer } from "@/components/forms/shared/FormRenderer";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { FormResponsePolicy } from "@/lib/submission-security";

interface FormSubmitComponentProps {
  formUrl: string;
  name: string;
  description: string;
  responsePolicy: FormResponsePolicy;
  content: FormElementInstance[];
}

function FormoraFooter() {
  return (
    <footer className="mt-6 px-2 text-center opacity-60 transition-opacity hover:opacity-80">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-border" />
        <div className="flex shrink-0 flex-col items-center">
          <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Powered by
          </span>
          <Link
            href="/"
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center gap-2 rounded-full px-2 py-1 text-xs font-semibold tracking-tight text-muted-foreground transition-colors hover:text-foreground"
            aria-label="Go to Formora home"
          >
            <ThemeLogo className="size-10" />
            <span className="text-lg">Formora</span>
          </Link>
        </div>
        <span className="h-px flex-1 bg-gradient-to-l from-transparent via-border to-border" />
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">
        Forms that feel effortless.
      </p>
    </footer>
  );
}

export default function FormSubmitComponent({
  formUrl,
  name,
  description,
  responsePolicy,
  content,
}: FormSubmitComponentProps) {
  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const isRestrictedPolicy =
    responsePolicy === "ONE_PER_BROWSER" || responsePolicy === "ONE_PER_IP";
  const [isCheckingSubmission, setIsCheckingSubmission] = useState(
    isRestrictedPolicy,
  );
  const [submitted, setSubmitted] = useState(false);
  const [wasAlreadySubmitted, setWasAlreadySubmitted] = useState(false);
  const [duplicateReason, setDuplicateReason] = useState<"browser" | "ip">(
    responsePolicy === "ONE_PER_IP" ? "ip" : "browser",
  );

  useEffect(() => {
    if (!isRestrictedPolicy) {
      return;
    }

    let active = true;
    const storageKey = `formora:submission-key:${formUrl}`;
    let hasLocalMarker = false;

    try {
      hasLocalMarker = Boolean(window.localStorage.getItem(storageKey));
    } catch {
      // The server-side signed cookie / IP check still works when storage is blocked.
    }

    void getSubmissionStatus(formUrl)
      .then((result) => {
        if (!active) return;
        if (result.alreadySubmitted || hasLocalMarker) {
          setWasAlreadySubmitted(true);
          setDuplicateReason(
            result.reason ?? (responsePolicy === "ONE_PER_IP" ? "ip" : "browser"),
          );
          setSubmitted(true);
        }
      })
      .catch(() => {
        // A status-check failure should not prevent a legitimate response.
      })
      .finally(() => {
        if (active) setIsCheckingSubmission(false);
      });

    return () => {
      active = false;
    };
  }, [formUrl, isRestrictedPolicy, responsePolicy]);

  const handleInputChange = (elementId: string, value: unknown) => {
    setSubmitError(null);
    setFormValues((prev) => ({ ...prev, [elementId]: value }));
    setFormErrors((prev) => {
      const next = { ...prev };
      delete next[elementId];
      return next;
    });
  };

  const validate = () => {
    const errors: Record<string, string> = {};
    for (const element of content) {
      const attrs = element.extraAttributes ?? {};
      const val = formValues[element.id];
      const isRequired = Boolean(attrs.required);

      if (isRequired) {
        if (element.type === "Checkbox") {
          const rawOptions = attrs.options;
          const hasOptions = Array.isArray(rawOptions) && rawOptions.length > 0;
          if (hasOptions) {
            if (!Array.isArray(val) || val.length === 0) {
              errors[element.id] = "Please select at least one option";
            }
          } else if (!val) {
            errors[element.id] = "This field is required";
          }
        } else if (
          val === undefined ||
          val === null ||
          val === "" ||
          (typeof val === "boolean" && !val)
        ) {
          errors[element.id] = "This field is required";
        }
      }

      if (errors[element.id] || typeof val !== "string" || val.trim() === "") {
        continue;
      }

      if (element.type === "TextField" || element.type === "TextArea") {
        const minLen = Number(attrs.minLength);
        const maxLen = Number(attrs.maxLength);
        if (Number.isFinite(minLen) && minLen > 0 && val.length < minLen) {
          errors[element.id] = `Must be at least ${minLen} characters`;
        } else if (Number.isFinite(maxLen) && maxLen > 0 && val.length > maxLen) {
          errors[element.id] = `Must be at most ${maxLen} characters`;
        } else if (element.type === "TextField" && typeof attrs.pattern === "string" && attrs.pattern.trim()) {
          try {
            if (!new RegExp(attrs.pattern).test(val)) {
              errors[element.id] = "Value does not match the required format";
            }
          } catch {
            // Ignore malformed author regex
          }
        }
      } else if (element.type === "EmailField") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim())) {
          errors[element.id] = "Please enter a valid email address";
        }
      } else if (element.type === "PhoneField") {
        if (!/^[+\d\s().-]{7,20}$/.test(val.trim())) {
          errors[element.id] = "Please enter a valid phone number";
        }
      } else if (element.type === "URLField") {
        try {
          const parsed = new URL(val.trim());
          if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            errors[element.id] = "URL must start with http:// or https://";
          }
        } catch {
          errors[element.id] = "Please enter a valid URL";
        }
      } else if (element.type === "NumberField") {
        const num = Number(val);
        const min = attrs.min !== "" && attrs.min !== undefined ? Number(attrs.min) : Number.NaN;
        const max = attrs.max !== "" && attrs.max !== undefined ? Number(attrs.max) : Number.NaN;
        if (!Number.isFinite(num)) {
          errors[element.id] = "Please enter a valid number";
        } else if (Number.isFinite(min) && num < min) {
          errors[element.id] = `Must be at least ${min}`;
        } else if (Number.isFinite(max) && num > max) {
          errors[element.id] = `Must be at most ${max}`;
        }
      } else if (element.type === "DatePicker") {
        const minDate = typeof attrs.minDate === "string" ? attrs.minDate.trim() : "";
        const maxDate = typeof attrs.maxDate === "string" ? attrs.maxDate.trim() : "";
        if (minDate && val < minDate) {
          errors[element.id] = `Date must be on or after ${minDate}`;
        } else if (maxDate && val > maxDate) {
          errors[element.id] = `Date must be on or before ${maxDate}`;
        }
      }
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const storageKey = `formora:submission-key:${formUrl}`;
      let submissionKey = crypto.randomUUID();

      if (isRestrictedPolicy) {
        try {
          const storedKey = window.localStorage.getItem(storageKey);
          if (storedKey) submissionKey = storedKey;
          // Persist the marker only after the server accepts the response.
        } catch {
          // The signed HttpOnly browser token remains available when storage is blocked.
        }
      }

      const result = await submitForm(
        formUrl,
        JSON.stringify(formValues),
        submissionKey,
      );
      if (isRestrictedPolicy) {
        try {
          window.localStorage.setItem(storageKey, submissionKey);
        } catch {
          // The signed HttpOnly browser token remains available.
        }
      }
      setWasAlreadySubmitted(result.duplicate);
      if (result.duplicate) {
        setDuplicateReason(
          result.reason ?? (responsePolicy === "ONE_PER_IP" ? "ip" : "browser"),
        );
      }
      setSubmitted(true);
    } catch (error) {
      setSubmitError(
        error instanceof Error && error.message
          ? error.message
          : "Something went wrong while submitting the form. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="mx-auto w-full max-w-xl">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border/70 bg-card p-8 text-center shadow-xs sm:p-12">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Check className="size-7" />
          </div>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
            {wasAlreadySubmitted ? "Response Already Submitted" : "Response Submitted"}
          </h2>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            {wasAlreadySubmitted
              ? duplicateReason === "ip"
                ? "A response has already been recorded from this network or IP address."
                : "This form response was already received from this browser."
              : <>Thank you for your response! Your answers for <span className="font-semibold text-foreground">{name}</span> have been recorded.</>}
          </p>
        </div>
        <FormoraFooter />
      </div>
    );
  }

  if (isRestrictedPolicy && isCheckingSubmission) {
    return (
      <div className="mx-auto w-full max-w-xl">
        <div className="rounded-2xl border border-border/70 bg-card p-8 text-center shadow-xs sm:p-12">
          <Loader2 className="mx-auto size-6 animate-spin text-primary" />
          <p className="mt-4 text-sm text-muted-foreground">Checking response status...</p>
        </div>
        <FormoraFooter />
      </div>
    );
  }

  return (
    <div className="relative mx-auto w-full max-w-2xl">
      <div className="absolute right-0 top-0 -mt-10 sm:-mt-12">
        <ThemeToggle />
      </div>

      <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs sm:p-10">
        <div className="border-b border-border/60 pb-6">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{name}</h1>
          {description ? (
            <p className="mt-2 wrap-break-word text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <FormFieldsRenderer
            elements={content}
            values={formValues}
            errors={formErrors}
            onChange={handleInputChange}
          />

          {submitError ? (
            <Alert variant="destructive">
              <AlertTitle>We couldn&apos;t submit your response</AlertTitle>
              <AlertDescription>
                {submitError} Your answers are still here, so you can try again.
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-2xs transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <span>Submit Response</span>
              )}
            </button>
          </div>
        </form>
      </div>
      <FormoraFooter />
    </div>
  );
}

