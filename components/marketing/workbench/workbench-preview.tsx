"use client";

import { Check } from "lucide-react";

import { AnswerValue, FormFieldItem } from "./types";

interface WorkbenchPreviewProps {
  fields: FormFieldItem[];
  answers: Record<string, AnswerValue>;
  submitted: boolean;
  onChangeAnswer: (fieldId: string, value: AnswerValue) => void;
  onSubmit: () => void;
  onReset: () => void;
}

export function WorkbenchPreview({
  fields,
  answers,
  submitted,
  onChangeAnswer,
  onSubmit,
  onReset,
}: WorkbenchPreviewProps) {
  return (
    <div className="p-5 sm:p-8 lg:p-12 w-full max-w-xl mx-auto min-h-[420px] lg:min-h-[520px] flex flex-col justify-center">
      {submitted ? (
        <div className="text-center py-10 space-y-4">
          <div className="size-12 rounded-full bg-primary/20 text-primary border border-primary/30 flex items-center justify-center mx-auto">
            <Check className="size-6" />
          </div>
          <h3 className="text-xl font-medium tracking-[-0.04em] text-foreground">
            Response recorded
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            This demonstrates the actual respondent submission flow in Formora. No redirects, no friction.
          </p>
          <button
            type="button"
            onClick={onReset}
            className="mt-2 text-xs font-medium text-primary underline underline-offset-4 hover:opacity-80"
          >
            Reset and test again
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="space-y-6"
        >
          <div className="border-b border-border/60 pb-3">
            <p className="text-xs font-mono uppercase text-muted-foreground tracking-wider">
              Customer Feedback
            </p>
            <p className="text-sm font-medium text-foreground mt-1">
              Please answer the following questions:
            </p>
          </div>

          {fields.map((field, idx) => (
            <div key={field.id} className="space-y-2">
              <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                <span className="font-mono text-muted-foreground">
                  {String(idx + 1).padStart(2, "0")}.
                </span>
                <span>{field.label}</span>
                {field.required && <span className="text-primary">*</span>}
              </label>

              {field.type === "choice" ? (
                <div className="space-y-1.5">
                  {field.options?.map((opt, i) => (
                    <label
                      key={i}
                      className={`flex items-center gap-2.5 rounded-lg border p-2.5 text-xs transition-colors cursor-pointer ${answers[field.id] === opt
                          ? "border-primary bg-primary/10 text-foreground font-medium"
                          : "border-border bg-background text-muted-foreground hover:border-border/80"
                        }`}
                    >
                      <input
                        type="radio"
                        name={field.id}
                        value={opt}
                        checked={answers[field.id] === opt}
                        onChange={() => onChangeAnswer(field.id, opt)}
                        className="hidden"
                      />
                      <span
                        className={`size-3.5 rounded-full border flex items-center justify-center ${answers[field.id] === opt
                            ? "border-primary bg-primary"
                            : "border-muted-foreground/50"
                          }`}
                      >
                        {answers[field.id] === opt && (
                          <span className="size-1.5 rounded-full bg-primary-foreground" />
                        )}
                      </span>
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              ) : field.type === "rating" ? (
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => onChangeAnswer(field.id, num)}
                      className={`size-10 rounded-lg border text-xs font-mono transition-all cursor-pointer ${Number(answers[field.id] ?? 0) >= num
                          ? "border-primary bg-primary/20 text-primary font-semibold"
                          : "border-border bg-background text-muted-foreground hover:border-border/80"
                        }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  type={field.type === "email" ? "email" : "text"}
                  required={field.required}
                  placeholder={field.placeholder}
                  value={answers[field.id] ?? ""}
                  onChange={(e) => onChangeAnswer(field.id, e.target.value)}
                  className="w-full rounded-xl border border-border/50 bg-background px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-2 focus:outline-primary focus:outline-offset-1"
                />
              )}
            </div>
          ))}

          <button
            type="submit"
            className="w-full rounded-xl bg-primary py-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer"
          >
            Submit Form Response
          </button>
        </form>
      )}
    </div>
  );
}
