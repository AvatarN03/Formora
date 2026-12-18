"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { createForm } from "@/actions/form";

import { canCreateForm, getFormLimitMessage } from "@/lib/form-limits";
import { cn } from "@/lib/utils";

import {
  FORM_DESCRIPTION_MAX_LENGTH,
  FORM_NAME_MAX_LENGTH,
  formSchema,
} from "@/schemas/form";

import type { FormValues } from "@/schemas/form";

function CharacterCounter({
  length,
  maxLength,
}: {
  length: number;
  maxLength: number;
}) {
  const isNearLimit = length >= maxLength - 10;
  const isOverLimit = length > maxLength;

  return (
    <span
      className={cn(
        "font-mono text-[11px] tabular-nums",
        isOverLimit
          ? "text-destructive"
          : isNearLimit
            ? "text-amber-600 dark:text-amber-400"
            : "text-muted-foreground",
      )}
    >
      {length}/{maxLength}
    </span>
  );
}

export default function CreateForm({
  totalForms,
}: {
  totalForms?: number;
} = {}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const limitReached = totalForms !== undefined && !canCreateForm(totalForms);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  async function onSubmit(values: FormValues) {
    if (limitReached) {
      toast.add({ title: getFormLimitMessage(), type: "error" });
      return;
    }

    try {
      const formId = await createForm(values);
      toast.add({ title: "Form created successfully!", type: "success" });
      form.reset();
      setOpen(false);
      if (formId) {
        router.push(`/builder/${formId}`);
      }
    } catch (error) {
      toast.add({
        title:
          error instanceof Error && error.message
            ? error.message
            : "Failed to create form. Please try again.",
        type: "error",
      });
    }
  }

  if (limitReached) {
    return (
      <TooltipProvider delay={150}>
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                aria-disabled="true"
                onClick={() =>
                  toast.add({
                    title: getFormLimitMessage(),
                    type: "error",
                  })
                }
                className="inline-flex cursor-not-allowed items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground opacity-50 shadow-xs"
              />
            }
          >
            <Plus className="size-4" />
            <span>New form</span>
          </TooltipTrigger>
          <TooltipContent>{getFormLimitMessage()}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90">
        <Plus className="size-4" />
        <span>New form</span>
      </DialogTrigger>

      <DialogContent className="max-sm:w-[calc(100%-2rem)] rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xl sm:max-w-lg">
        <DialogHeader className="border-b border-border/40  pr-8">
          <DialogTitle className="text-2xl font-bold tracking-tight text-foreground">
            Create a new form
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="min-w-0 space-y-5 pt-3">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => {
                const nameLength = (field.value ?? "").length;

                return (
                  <FormItem>
                    <div className="flex items-center justify-between gap-2">
                      <FormLabel className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-foreground">
                        Form name
                      </FormLabel>
                      <CharacterCounter
                        length={nameLength}
                        maxLength={FORM_NAME_MAX_LENGTH}
                      />
                    </div>
                    <FormControl>
                      <Input
                        maxLength={FORM_NAME_MAX_LENGTH}
                        className="h-11 rounded-xl border border-border/60 bg-secondary/50 px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:bg-background focus:border-primary focus:outline-2 focus:outline-primary focus:outline-offset-1 transition-colors"
                        placeholder="e.g. Customer Feedback Survey"
                        {...field}
                        onChange={(event) => {
                          field.onChange(event);
                          void form.trigger("name");
                        }}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                );
              }}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => {
                const descriptionLength = (field.value ?? "").length;

                return (
                  <FormItem>
                    <div className="flex items-center justify-between gap-2">
                      <FormLabel className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-foreground">
                        Description
                      </FormLabel>
                      <CharacterCounter
                        length={descriptionLength}
                        maxLength={FORM_DESCRIPTION_MAX_LENGTH}
                      />
                    </div>
                    <FormControl>
                      <Textarea
                        maxLength={FORM_DESCRIPTION_MAX_LENGTH}
                        rows={2}
                        className="min-h-20 resize-none rounded-xl border border-border/60 bg-secondary/50 p-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:bg-background focus:border-primary focus:outline-2 focus:outline-primary focus:outline-offset-1 transition-colors"
                        placeholder="Describe what this form is used for (optional)"
                        {...field}
                        onChange={(event) => {
                          field.onChange(event);
                          void form.trigger("description");
                        }}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                );
              }}
            />

            <DialogFooter className="border-t border-border/40 pt-5 flex flex-row items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={form.formState.isSubmitting}
                className="flex-1 rounded-xl border border-border/60 text-muted-foreground hover:text-foreground text-sm font-medium"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:opacity-95 shadow-none transition-opacity"
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting ? (
                  <>
                    <Spinner className="mr-2 size-4" />
                    <span>Creating form...</span>
                  </>
                ) : (
                  <>
                    Create form
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
