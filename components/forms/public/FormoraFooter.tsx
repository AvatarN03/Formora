"use client";

import Link from "next/link";

import { ThemeLogo } from "@/components/custom/theme-logo";

export function FormoraFooter() {
  return (
    <footer className="mt-6 px-2 text-center opacity-60 transition-opacity hover:opacity-80">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-linear-to-r from-transparent via-border to-border" />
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
        <span className="h-px flex-1 bg-linear-to-l from-transparent via-border to-border" />
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">
        Forms that feel effortless.
      </p>
    </footer>
  );
}
