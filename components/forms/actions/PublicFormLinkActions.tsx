"use client";

import Link from "next/link";

import { Check, Copy, ExternalLink } from "lucide-react";

import { useCopyPublicLink } from "@/hooks/use-copy-public-link";

export default function PublicFormLinkActions({ shareURL }: { shareURL: string }) {
  const { copiedKey, copyShareUrl } = useCopyPublicLink();
  const copied = copiedKey === shareURL;
  const publicPath = `/f/${shareURL}`;

  const copyLink = () =>
    copyShareUrl(shareURL, {
      key: shareURL,
      successTitle: "Public link copied",
    });

  return (
    <>
      {/* Mobile: compact copy-link icon button to keep all actions on one row */}
      <button
        type="button"
        onClick={() => void copyLink()}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card/85 text-foreground shadow-2xs transition-colors hover:bg-secondary sm:hidden"
        aria-label={copied ? "Public link copied" : "Copy public form link"}
        title={copied ? "Copied" : "Copy public form link"}
      >
        {copied ? (
          <Check className="size-3.5 text-primary" />
        ) : (
          <Copy className="size-3.5" />
        )}
      </button>

      {/* Tablet / Desktop: full public path + copy + open */}
      <div className="hidden min-w-0 items-center gap-1 rounded-lg border border-border/70 bg-card/80 px-2 py-1 shadow-2xs sm:flex">
        <span
          aria-hidden="true"
          className="ml-1 size-1.5 shrink-0 rounded-full bg-primary"
        />
        <Link
          href={publicPath}
          target="_blank"
          rel="noreferrer"
          prefetch={false}
          className="max-w-40 truncate px-1 font-mono text-[11px] font-medium text-foreground/85 hover:text-primary hover:underline"
          title="Open public form"
        >
          /f/{shareURL}
        </Link>
        <button
          type="button"
          onClick={() => void copyLink()}
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label={copied ? "Public link copied" : "Copy public form link"}
          title={copied ? "Copied" : "Copy public form link"}
        >
          {copied ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
        </button>
        <Link
          href={publicPath}
          target="_blank"
          rel="noreferrer"
          prefetch={false}
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Visit public form"
          title="Visit public form"
        >
          <ExternalLink className="size-3.5" />
        </Link>
      </div>
    </>
  );
}
