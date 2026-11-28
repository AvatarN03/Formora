"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import {
  Check,
  ClipboardList,
  Copy,
  CopyPlus,
  ExternalLink,
  EyeOff,
  FilePenLine,
  FileText,
  Globe,
  MoreHorizontal,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import { cn } from "cn";

import { deleteForm, duplicateForm, unpublishForm } from "@/actions/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { FilterTabsBar, type FilterTabOption } from "@/components/shared/filter-tabs-bar";
import { toast } from "@/components/ui/toast";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import CreateForm from "./createForm";

export interface FormItem {
  id: number;
  userId: string;
  name: string;
  description: string;
  content: string;
  published: boolean;
  visits: number;
  submissions: number;
  shareURL: string;
  createdAt: Date;
}

interface FormsViewProps {
  forms: FormItem[];
}

/**
 * Shared column template so the legend and every row line up.
 * Publication state moved into the identity cell, freeing a column for metrics.
 * Below `lg` the completion/bounce cells collapse, keeping the registry readable.
 */
const ROW_GRID =
  "md:grid-cols-[minmax(0,1fr)_4.5rem_5.5rem_auto] lg:grid-cols-[minmax(0,1fr)_4.5rem_5.5rem_6.5rem_5rem_auto]";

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
function StatusIcon({ published, name }: { published: boolean; name: string }) {
  const Icon = published ? Globe : FilePenLine;

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            role="img"
            aria-label={`${name} is ${published ? "published" : "a draft"}`}
            className={cn(
              "inline-flex size-8 shrink-0 items-center justify-center rounded-lg",
              published
                ? "border border-orange-500/40 bg-orange-500 text-white shadow-xs dark:border-orange-400/40 dark:text-black"
                : "border border-border/70 bg-muted/40 text-muted-foreground",
            )}
          />
        }
      >
        <Icon className="size-4" />
      </TooltipTrigger>
      <TooltipContent>
        {published ? "Published — live and collecting responses" : "Draft — not published yet"}
      </TooltipContent>
    </Tooltip>
  );
}

function Stat({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline gap-1.5 md:flex-col md:items-end md:gap-0.5",
        className,
      )}
    >
      <span className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase md:hidden">
        {label}
      </span>
      <span className="font-mono text-sm tabular-nums text-foreground">{value}</span>
    </div>
  );
}

function CompletionCell({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 md:flex-col md:items-end md:gap-1", className)}>
      <span className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase md:hidden">
        Completion
      </span>
      <span className="hidden h-1 w-12 overflow-hidden rounded-full bg-border/70 md:block">
        <span
          className="block h-full rounded-full bg-primary"
          style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }}
        />
      </span>
      <span className="font-mono text-sm tabular-nums text-foreground">{value}%</span>
    </div>
  );
}

export function FormsView({ forms }: FormsViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"all" | "published" | "draft">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [formToDelete, setFormToDelete] = useState<FormItem | null>(null);
  const [busyFormId, setBusyFormId] = useState<number | null>(null);
  const [copiedFormId, setCopiedFormId] = useState<number | null>(null);

  const handleCopyLink = async (form: FormItem) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/f/${form.shareURL}`);
      setCopiedFormId(form.id);
      toast.add({
        title: "Link copied",
        description: `The public link for "${form.name}" is ready to share.`,
        type: "success",
      });
      window.setTimeout(() => {
        setCopiedFormId((current) => (current === form.id ? null : current));
      }, 1600);
    } catch {
      toast.add({
        title: "Unable to copy link",
        description: "Open the public form and copy the URL manually.",
        type: "error",
      });
    }
  };

  const handleDuplicate = async (form: FormItem) => {
    setBusyFormId(form.id);
    try {
      await duplicateForm(String(form.id));
      toast.add({
        title: "Form duplicated",
        description: `Created a draft copy of "${form.name}".`,
        type: "success",
      });
      router.refresh();
    } catch (error) {
      toast.add({
        title: "Unable to duplicate form",
        description: error instanceof Error ? error.message : "Please try again.",
        type: "error",
      });
    } finally {
      setBusyFormId(null);
    }
  };

  const handleUnpublish = async (form: FormItem) => {
    setBusyFormId(form.id);
    try {
      await unpublishForm(String(form.id));
      toast.add({
        title: "Form unpublished",
        description: `"${form.name}" is now a draft and no longer accepts responses.`,
        type: "success",
      });
      router.refresh();
    } catch (error) {
      toast.add({
        title: "Unable to unpublish form",
        description: error instanceof Error ? error.message : "Please try again.",
        type: "error",
      });
    } finally {
      setBusyFormId(null);
    }
  };

  const handleDelete = async () => {
    if (!formToDelete) return;
    const target = formToDelete;
    setBusyFormId(target.id);
    try {
      await deleteForm(String(target.id));
      toast.add({
        title: "Form deleted",
        description: `"${target.name}" and its responses have been removed.`,
        type: "success",
      });
      setFormToDelete(null);
      router.refresh();
    } catch (error) {
      toast.add({
        title: "Unable to delete form",
        description: error instanceof Error ? error.message : "Please try again.",
        type: "error",
      });
    } finally {
      setBusyFormId(null);
    }
  };

  const filteredForms = useMemo(() => {
    return forms.filter((form) => {
      if (activeTab === "published" && !form.published) return false;
      if (activeTab === "draft" && form.published) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = form.name.toLowerCase().includes(query);
        const matchesDesc = form.description
          ? form.description.toLowerCase().includes(query)
          : false;
        if (!matchesName && !matchesDesc) return false;
      }

      return true;
    });
  }, [forms, activeTab, searchQuery]);

  const filterTabs: FilterTabOption<"all" | "published" | "draft">[] = [
    { value: "all", label: "All" },
    { value: "published", label: "Published" },
    { value: "draft", label: "Drafts" },
  ];

  const selectionLabel =
    activeTab === "published"
      ? filteredForms.length === 1
        ? "published form"
        : "published forms"
      : activeTab === "draft"
        ? filteredForms.length === 1
          ? "draft"
          : "drafts"
        : filteredForms.length === 1
          ? "form"
          : "forms";

  return (
    <TooltipProvider delay={150}>
      <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/60 shadow-xs">
        <FilterTabsBar
          tabs={filterTabs}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search forms..."
        />

        {forms.length === 0 ? (
          <Empty className="min-h-72 rounded-none border-0 px-6 py-16">
            <EmptyHeader>
              <EmptyMedia variant="icon" className="size-12 rounded-2xl text-primary">
                <FileText className="size-6" />
              </EmptyMedia>
              <EmptyTitle>No forms in this workspace yet</EmptyTitle>
              <EmptyDescription className="max-w-sm">
                Start from a blank canvas in the builder, add your questions, then publish a link
                when you are ready to collect responses.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <CreateForm />
            </EmptyContent>
          </Empty>
        ) : filteredForms.length === 0 ? (
          <Empty className="min-h-64 rounded-none border-0 px-6 py-14">
            <EmptyHeader>
              <EmptyMedia variant="icon" className="size-10 rounded-xl text-muted-foreground">
                <Search className="size-4" />
              </EmptyMedia>
              <EmptyTitle className="text-sm">No forms match this view</EmptyTitle>
              <EmptyDescription className="max-w-xs text-xs">
                {searchQuery
                  ? `Nothing found for "${searchQuery}".`
                  : `There are no ${activeTab} forms right now.`}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("all");
                  setSearchQuery("");
                }}
                className="font-mono text-xs text-primary underline underline-offset-4 hover:opacity-80"
              >
                Reset filters
              </button>
            </EmptyContent>
          </Empty>
        ) : (
          <>
            {/* Column legend — desktop only */}
            <div
              className={`hidden items-center gap-4 border-b border-border/50 bg-muted/25 px-5 py-2.5 font-mono text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase md:grid ${ROW_GRID}`}
            >
              <span>Form</span>
              <span className="text-right">Visits</span>
              <span className="text-right">Responses</span>
              <span className="hidden text-right lg:block">Completion</span>
              <span className="hidden text-right lg:block">Bounce</span>
              <span className="text-right">Actions</span>
            </div>

            <ul className="divide-y divide-border/50">
              {filteredForms.map((form) => {
                const completion =
                  form.visits > 0
                    ? Math.round((form.submissions / form.visits) * 100)
                    : 0;
                const bounce = form.visits > 0 ? 100 - completion : 0;
                const isBusy = busyFormId === form.id;
                const isCopied = copiedFormId === form.id;

                return (
                  <li
                    key={form.id}
                    className={cn(
                      "group px-4 py-4 transition-colors hover:bg-muted/25 sm:px-5 md:grid md:items-center md:gap-4 md:py-3.5",
                      ROW_GRID,
                      isBusy && "pointer-events-none opacity-60",
                    )}
                  >
                    {/* Identity: status icon, name, created date, description */}
                    <div className="flex min-w-0 items-start gap-3">
                      <StatusIcon published={form.published} name={form.name} />
                      <div className="min-w-0 flex-1">
                        <div className="flex min-w-0 items-baseline gap-2">
                          <Link
                            href={`/builder/${form.id}`}
                            className="min-w-0 truncate text-sm font-semibold text-foreground underline-offset-4 transition-colors group-hover:text-primary hover:underline"
                          >
                            {form.name}
                          </Link>
                          <span
                            title={`Created ${absoluteDate(form.createdAt)}`}
                            className="shrink-0 font-mono text-[10px] text-muted-foreground/70"
                          >
                            {relativeDate(form.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {form.description || "No description yet."}
                        </p>
                      </div>
                    </div>

                    {/* Metrics: inline row on mobile, grid cells on desktop */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 pl-11 md:mt-0 md:contents md:pl-0">
                      <Stat label="Visits" value={form.visits.toLocaleString()} />
                      <Stat label="Responses" value={form.submissions.toLocaleString()} />
                      <CompletionCell
                        value={completion}
                        className="md:hidden lg:flex"
                      />
                      <Stat
                        label="Bounce"
                        value={`${bounce}%`}
                        className="md:hidden lg:flex"
                      />
                    </div>

                    {/* Actions */}
                    <div className="mt-3 flex items-center justify-end gap-1.5 pl-11 md:mt-0 md:pl-0">
                      <Link
                        href={`/forms/${form.id}`}
                        aria-label={`View responses for ${form.name}`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                          className:
                            "rounded-lg border-border/70 text-muted-foreground hover:text-foreground",
                        })}
                      >
                        <ClipboardList className="size-4" />
                        <span className="hidden sm:inline">Responses</span>
                      </Link>

                      {form.published ? (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <a
                                href={`/f/${form.shareURL}`}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Open public form for ${form.name}`}
                                className={buttonVariants({
                                  variant: "outline",
                                  size: "icon-sm",
                                  className:
                                    "rounded-lg border-border/70 text-muted-foreground hover:text-foreground",
                                })}
                              />
                            }
                          >
                            <ExternalLink className="size-4" />
                          </TooltipTrigger>
                          <TooltipContent>Open public form</TooltipContent>
                        </Tooltip>
                      ) : null}

                      <DropdownMenu>
                        <DropdownMenuTrigger
                          disabled={isBusy}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                          aria-label={`More actions for ${form.name}`}
                        >
                          <MoreHorizontal className="size-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="min-w-48">
                          {form.published ? (
                            <DropdownMenuItem onClick={() => void handleCopyLink(form)}>
                              {isCopied ? (
                                <Check className="size-4 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Copy className="size-4" />
                              )}
                              {isCopied ? "Link copied" : "Copy public link"}
                            </DropdownMenuItem>
                          ) : null}
                          <DropdownMenuItem render={<Link href={`/builder/${form.id}`} />}>
                            <Pencil className="size-4" />
                            Edit form
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => void handleDuplicate(form)}>
                            <CopyPlus className="size-4" />
                            Duplicate
                          </DropdownMenuItem>
                          {form.published ? (
                            <DropdownMenuItem onClick={() => void handleUnpublish(form)}>
                              <EyeOff className="size-4" />
                              Unpublish
                            </DropdownMenuItem>
                          ) : null}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setFormToDelete(form)}
                          >
                            <Trash2 className="size-4" />
                            Delete form
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 bg-muted/20 px-4 py-2.5 font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase sm:px-5">
              <span>
                {filteredForms.length} {selectionLabel}
                {searchQuery ? ` matching “${searchQuery}”` : ""}
              </span>
              <span className="hidden sm:inline">Newest first</span>
            </div>
          </>
        )}

        <AlertDialog
          open={Boolean(formToDelete)}
          onOpenChange={(open) => {
            if (!open && busyFormId === null) setFormToDelete(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete &ldquo;{formToDelete?.name}&rdquo;?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete the form and all of its collected responses. This
                action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={busyFormId !== null}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => void handleDelete()}
                disabled={busyFormId !== null}
              >
                {busyFormId !== null ? "Deleting..." : "Delete form"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </TooltipProvider>
  );
}
