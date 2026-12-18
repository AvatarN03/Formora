"use client";

import Link from "next/link";

import { formatDistanceToNow } from "date-fns";
import {
  CalendarOff,
  Check,
  Copy,
  CopyPlus,
  ExternalLink,
  EyeOff,
  FilePenLine,
  Globe,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import {
  formatExpiryDateTime,
  formatExpirySummary,
  getFormLifecycleStatus,
} from "@/lib/form-expiry";
import { cn } from "@/lib/utils";

export interface FormItem {
  id: number;
  userId: string;
  name: string;
  description: string;
  published: boolean;
  expiresAt: Date | null;
  visits: number;
  submissions: number;
  shareURL: string;
  createdAt: Date;
}

function relativeDate(date: Date) {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

function absoluteDate(date: Date) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Publication state as a leading icon chip instead of a dedicated column. */
export function StatusIcon({
  published,
  expiresAt,
  name,
}: {
  published: boolean;
  expiresAt: Date | null;
  name: string;
}) {
  const status = getFormLifecycleStatus({ published, expiresAt });
  const Icon =
    status === "live"
      ? Globe
      : status === "expired"
        ? CalendarOff
        : FilePenLine;

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            role="img"
            aria-label={`${name} is ${status === "live" ? "published" : status === "expired" ? "expired" : "a draft"}`}
            className={cn(
              "inline-flex size-8 shrink-0 items-center justify-center rounded-lg",
              status === "live"
                ? "border border-orange-500/40 bg-orange-500 text-white shadow-xs dark:border-orange-400/40 dark:text-black"
                : status === "expired"
                  ? "border border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "border border-border/70 bg-muted/40 text-muted-foreground",
            )}
          />
        }
      >
        <Icon className="size-4" />
      </TooltipTrigger>
      <TooltipContent>
        {status === "live"
          ? expiresAt
            ? `Published — closes ${formatExpiryDateTime(expiresAt)}`
            : "Published — live and collecting responses"
          : status === "expired"
            ? `Expired — closed ${expiresAt ? formatExpiryDateTime(expiresAt) : ""}`
            : "Draft — not published yet"}
      </TooltipContent>
    </Tooltip>
  );
}

/** Structured metric cell for mobile form cards. */
export function MobileMetricTile({
  label,
  value,
  progress,
}: {
  label: string;
  value: string;
  progress?: number;
}) {
  return (
    <div className="flex flex-col justify-between bg-background/60 px-3 py-2">
      <span className="font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
        {label}
      </span>
      <div className="mt-1 flex items-center justify-between gap-2">
        <span className="font-mono text-sm font-medium tabular-nums text-foreground">
          {value}
        </span>
        {typeof progress === "number" ? (
          <span className="h-1 w-10 overflow-hidden rounded-full bg-border/70">
            <span
              className="block h-full rounded-full bg-primary"
              style={{ width: `${Math.min(Math.max(progress, 0), 100)}%` }}
            />
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** Centered completion bar + percentage for the desktop forms table. */
export function CompletionCell({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      <span className="h-1 w-12 overflow-hidden rounded-full bg-border/70">
        <span
          className="block h-full rounded-full bg-primary"
          style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }}
        />
      </span>
      <span className="font-mono text-sm tabular-nums text-foreground">{value}%</span>
    </div>
  );
}

/** Leading status icon, form title, description, and creation/expiry metadata. */
export function FormIdentity({ form }: { form: FormItem }) {
  const status = getFormLifecycleStatus(form);
  const expirySummary = form.published
    ? formatExpirySummary(form.expiresAt)
    : null;

  return (
    <div className="flex min-w-0 items-start gap-3">
      <StatusIcon
        published={form.published}
        expiresAt={form.expiresAt}
        name={form.name}
      />
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-baseline gap-2">
          <Link
            href={`/forms/${form.id}`}
            className="min-w-0 truncate text-sm font-semibold text-foreground underline-offset-4 transition-colors group-hover:text-primary hover:underline"
          >
            {form.name}
          </Link>
          <span
            title={`Created ${absoluteDate(form.createdAt)}`}
            className="hidden shrink-0 font-mono text-[10px] text-muted-foreground/70 sm:inline"
          >
            {relativeDate(form.createdAt)}
          </span>
        </div>
        <div className="mt-0.5 flex min-w-0 items-center gap-2">
          <p className="hidden min-w-0 truncate text-xs text-muted-foreground md:block">
            {form.description || "No description yet."}
          </p>
          {expirySummary ? (
            <span
              title={
                form.expiresAt
                  ? formatExpiryDateTime(form.expiresAt)
                  : "No automatic expiration"
              }
              className={cn(
                "shrink-0 font-mono text-[10px]",
                status === "expired"
                  ? "font-medium text-amber-700 dark:text-amber-300"
                  : "text-muted-foreground/75",
              )}
            >
              <span className="hidden md:inline">· </span>
              {expirySummary}
            </span>
          ) : null}
        </div>
        <span
          title={`Created ${absoluteDate(form.createdAt)}`}
          className="mt-1 block font-mono text-[10px] text-muted-foreground/70 sm:hidden"
        >
          Created {relativeDate(form.createdAt)}
        </span>
      </div>
    </div>
  );
}

/** Shared row actions overflow menu. */
export function FormRowActions({
  form,
  isBusy,
  isCopied,
  canDuplicate = true,
  onCopyLink,
  onDuplicate,
  onUnpublish,
  onRequestDelete,
}: {
  form: FormItem;
  isBusy: boolean;
  isCopied: boolean;
  canDuplicate?: boolean;
  onCopyLink: (form: FormItem) => void;
  onDuplicate: (form: FormItem) => void;
  onUnpublish: (form: FormItem) => void;
  onRequestDelete: (form: FormItem) => void;
}) {
  return (
    <div className="flex items-center justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={isBusy}
          className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
          aria-label={`More actions for ${form.name}`}
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          <DropdownMenuItem render={<Link href={`/builder/${form.id}`} />}>
            <Pencil className="size-4" />
            Edit form
          </DropdownMenuItem>
          {form.published ? (
            <>
              <DropdownMenuItem onClick={() => onCopyLink(form)}>
                {isCopied ? (
                  <Check className="size-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="size-4" />
                )}
                {isCopied ? "Link copied" : "Copy public link"}
              </DropdownMenuItem>
              <DropdownMenuItem
                render={
                  <a
                    href={`/f/${form.shareURL}`}
                    target="_blank"
                    rel="noreferrer"
                  />
                }
              >
                <ExternalLink className="size-4" />
                Open public form
              </DropdownMenuItem>
            </>
          ) : null}
          <DropdownMenuItem
            aria-disabled={!canDuplicate}
            className={!canDuplicate ? "cursor-not-allowed opacity-50" : undefined}
            onClick={() => onDuplicate(form)}
          >
            <CopyPlus className="size-4" />
            Duplicate
          </DropdownMenuItem>
          {form.published ? (
            <DropdownMenuItem onClick={() => onUnpublish(form)}>
              <EyeOff className="size-4" />
              Unpublish
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => onRequestDelete(form)}>
            <Trash2 className="size-4" />
            Delete form
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
