"use client";

import { CalendarOff } from "lucide-react";

import { ThemeToggle } from "@/components/custom/theme-toggle";
import { FormoraFooter } from "@/components/forms/public/FormoraFooter";

import { formatExpiryDateTime } from "@/lib/form-expiry";

interface FormExpiredViewProps {
  name: string;
  expiresAt?: Date | string | null;
}

export default function FormExpiredView({ name, expiresAt }: FormExpiredViewProps) {
  const isoTimestamp =
    expiresAt instanceof Date
      ? expiresAt.toISOString()
      : typeof expiresAt === "string"
        ? expiresAt
        : undefined;

  return (
    <div className="relative mx-auto w-full max-w-xl">
      <div className="absolute right-0 top-0 -mt-10 sm:-mt-12">
        <ThemeToggle />
      </div>

      <div className="flex flex-col items-center justify-center rounded-2xl border border-border/70 bg-card p-8 text-center shadow-xs sm:p-12">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <CalendarOff className="size-7" />
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
          This form has expired
        </h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">{name}</span> is no longer
          accepting responses
          {expiresAt ? (
            <>
              {" "}
              as of{" "}
              <time
                dateTime={isoTimestamp}
                suppressHydrationWarning
                className="font-medium text-foreground"
              >
                {formatExpiryDateTime(expiresAt)}
              </time>
            </>
          ) : null}
          .
        </p>
      </div>

      <FormoraFooter />
    </div>
  );
}
