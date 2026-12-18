"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { FileText, Search } from "lucide-react";

import { useCopyPublicLink } from "@/hooks/use-copy-public-link";

import CreateForm from "./createForm";
import {
  CompletionCell,
  FormIdentity,
  FormRowActions,
  MobileMetricTile,
} from "./form-row-parts";

import { FilterTabsBar } from "@/components/shared/filter-tabs-bar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

import { deleteForm, duplicateForm, unpublishForm } from "@/actions/form";

import { getFormLifecycleStatus } from "@/lib/form-expiry";
import { canCreateForm, getFormLimitMessage } from "@/lib/form-limits";
import { computeFormRates } from "@/lib/form-metrics";
import { cn } from "@/lib/utils";

import type { FilterTabOption } from "@/components/shared/filter-tabs-bar";
import type { FormItem } from "./form-row-parts";

export type { FormItem };

interface FormsViewProps {
  forms: FormItem[];
}

const FILTER_TABS: FilterTabOption<"all" | "live" | "expired" | "draft">[] = [
  { value: "all", label: "All" },
  { value: "live", label: "Live" },
  { value: "expired", label: "Expired" },
  { value: "draft", label: "Drafts" },
];

export function FormsView({ forms }: FormsViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"all" | "live" | "expired" | "draft">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [formToDelete, setFormToDelete] = useState<FormItem | null>(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState("");
  const [busyFormId, setBusyFormId] = useState<number | null>(null);
  const { copiedKey, copyShareUrl } = useCopyPublicLink();

  const runFormMutation = async (
    formId: number,
    mutation: () => Promise<unknown>,
    messages: {
      successTitle: string;
      successDescription: string;
      errorTitle: string;
    },
    onSuccess?: () => void,
  ) => {
    setBusyFormId(formId);
    try {
      await mutation();
      toast.add({
        title: messages.successTitle,
        description: messages.successDescription,
        type: "success",
      });
      onSuccess?.();
      router.refresh();
    } catch (error) {
      toast.add({
        title: messages.errorTitle,
        description: error instanceof Error ? error.message : "Please try again.",
        type: "error",
      });
    } finally {
      setBusyFormId(null);
    }
  };

  const handleCopyLink = (form: FormItem) => {
    void copyShareUrl(form.shareURL, {
      key: form.id,
      successDescription: `The public link for "${form.name}" is ready to share.`,
    });
  };

  const handleDuplicate = (form: FormItem) => {
    if (!canDuplicate) {
      toast.add({
        title: "Unable to duplicate form",
        description: getFormLimitMessage(),
        type: "error",
      });
      return;
    }

    return runFormMutation(form.id, () => duplicateForm(String(form.id)), {
      successTitle: "Form duplicated",
      successDescription: `Created a draft copy of "${form.name}".`,
      errorTitle: "Unable to duplicate form",
    });
  };

  const handleUnpublish = (form: FormItem) =>
    runFormMutation(form.id, () => unpublishForm(String(form.id)), {
      successTitle: "Form unpublished",
      successDescription: `"${form.name}" is now a draft and no longer accepts responses.`,
      errorTitle: "Unable to unpublish form",
    });

  const openDeleteDialog = (form: FormItem) => {
    setDeleteConfirmName("");
    setFormToDelete(form);
  };

  const closeDeleteDialog = () => {
    if (busyFormId !== null) return;
    setFormToDelete(null);
    setDeleteConfirmName("");
  };

  const canConfirmDelete = Boolean(
    formToDelete && deleteConfirmName === formToDelete.name,
  );

  const handleDelete = () => {
    if (!formToDelete || deleteConfirmName !== formToDelete.name) return;
    const target = formToDelete;
    return runFormMutation(
      target.id,
      () => deleteForm(String(target.id)),
      {
        successTitle: "Form deleted",
        successDescription: `"${target.name}" and its responses have been removed.`,
        errorTitle: "Unable to delete form",
      },
      () => {
        setFormToDelete(null);
        setDeleteConfirmName("");
      },
    );
  };

  const canDuplicate = canCreateForm(forms.length);

  const filteredForms = useMemo(() => {
    return forms.filter((form) => {
      if (activeTab !== "all" && getFormLifecycleStatus(form) !== activeTab) {
        return false;
      }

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

  const selectionLabel =
    activeTab === "live"
      ? filteredForms.length === 1
        ? "live form"
        : "live forms"
      : activeTab === "expired"
        ? filteredForms.length === 1
          ? "expired form"
          : "expired forms"
        : activeTab === "draft"
          ? filteredForms.length === 1
            ? "draft"
            : "drafts"
          : filteredForms.length === 1
            ? "form"
            : "forms";

  return (
    <TooltipProvider delay={150}>
      <div className="overflow-hidden rounded-xl border border-border/60 bg-card/60 shadow-xs">
        <FilterTabsBar
          tabs={FILTER_TABS}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search forms..."
          summary={`${filteredForms.length} ${selectionLabel}`}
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
              <CreateForm totalForms={0} />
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
            {/* Desktop table */}
            <div className="hidden md:block">
              <Table className="table-fixed">
                <TableHeader className="bg-muted/25 [&_tr]:border-border/50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="h-10 pl-5 pr-4 text-left font-mono text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
                      Form
                    </TableHead>
                    <TableHead className="h-10 w-24 px-4 text-center font-mono text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
                      Visits
                    </TableHead>
                    <TableHead className="h-10 w-28 px-4 text-center font-mono text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
                      Responses
                    </TableHead>
                    <TableHead className="hidden h-10 w-32 px-4 text-center font-mono text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase lg:table-cell">
                      Completion
                    </TableHead>
                    <TableHead className="hidden h-10 w-24 px-4 text-center font-mono text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase lg:table-cell">
                      Bounce
                    </TableHead>
                    <TableHead className="h-10 w-24 pl-4 pr-5 text-right font-mono text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-border/50">
                  {filteredForms.map((form) => {
                    const { completionPercent, bouncePercent } = computeFormRates(
                      form.visits,
                      form.submissions,
                    );
                    const isBusy = busyFormId === form.id;
                    const isCopied = copiedKey === form.id;

                    return (
                      <TableRow
                        key={form.id}
                        className={cn(
                          "group border-border/50 transition-colors hover:bg-muted/25",
                          isBusy && "pointer-events-none opacity-60",
                        )}
                      >
                        <TableCell className="py-3.5 pl-5 pr-4 whitespace-normal">
                          <FormIdentity form={form} />
                        </TableCell>
                        <TableCell className="px-4 py-3.5 text-center font-mono text-sm tabular-nums text-foreground">
                          {form.visits.toLocaleString()}
                        </TableCell>
                        <TableCell className="px-4 py-3.5 text-center font-mono text-sm tabular-nums text-foreground">
                          {form.submissions.toLocaleString()}
                        </TableCell>
                        <TableCell className="hidden px-4 py-3.5 text-center lg:table-cell">
                          <CompletionCell value={completionPercent} />
                        </TableCell>
                        <TableCell className="hidden px-4 py-3.5 text-center font-mono text-sm tabular-nums text-foreground lg:table-cell">
                          {bouncePercent}%
                        </TableCell>
                        <TableCell className="py-3.5 pl-4 pr-5 text-right">
                          <FormRowActions
                            form={form}
                            isBusy={isBusy}
                            isCopied={isCopied}
                            canDuplicate={canDuplicate}
                            onCopyLink={handleCopyLink}
                            onDuplicate={(target) => void handleDuplicate(target)}
                            onUnpublish={(target) => void handleUnpublish(target)}
                            onRequestDelete={openDeleteDialog}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile list */}
            <ul className="divide-y divide-border/50 md:hidden">
              {filteredForms.map((form) => {
                const { completionPercent, bouncePercent } = computeFormRates(
                  form.visits,
                  form.submissions,
                );
                const isBusy = busyFormId === form.id;
                const isCopied = copiedKey === form.id;

                return (
                  <li
                    key={form.id}
                    className={cn(
                      "group space-y-3 px-4 py-4 transition-colors hover:bg-muted/25 sm:px-5",
                      isBusy && "pointer-events-none opacity-60",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <FormIdentity form={form} />
                      <div className="shrink-0">
                        <FormRowActions
                          form={form}
                          isBusy={isBusy}
                          isCopied={isCopied}
                          canDuplicate={canDuplicate}
                          onCopyLink={handleCopyLink}
                          onDuplicate={(target) => void handleDuplicate(target)}
                          onUnpublish={(target) => void handleUnpublish(target)}
                          onRequestDelete={openDeleteDialog}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border/50 bg-border/50 sm:grid-cols-4">
                      <MobileMetricTile label="Visits" value={form.visits.toLocaleString()} />
                      <MobileMetricTile
                        label="Responses"
                        value={form.submissions.toLocaleString()}
                      />
                      <MobileMetricTile
                        label="Completion"
                        value={`${completionPercent}%`}
                        progress={completionPercent}
                      />
                      <MobileMetricTile label="Bounce" value={`${bouncePercent}%`} />
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center justify-end border-t border-border/50 bg-muted/20 px-4 py-2.5 font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase sm:px-5">
              <span>Newest first</span>
            </div>
          </>
        )}

        <Dialog
          open={Boolean(formToDelete)}
          onOpenChange={(open) => {
            if (!open) closeDeleteDialog();
          }}
        >
          <DialogContent
            showCloseButton={busyFormId === null}
            className="sm:max-w-md"
          >
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (canConfirmDelete && busyFormId === null) {
                  void handleDelete();
                }
              }}
              className="grid gap-6"
            >
              <DialogHeader>
                <DialogTitle>Delete &ldquo;{formToDelete?.name}&rdquo;?</DialogTitle>
                <DialogDescription>
                  This will permanently delete the form and all of its collected responses. This
                  action cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2 text-left">
                <Label
                  htmlFor="delete-form-confirm-input"
                  className="block text-xs leading-relaxed text-muted-foreground"
                >
                  Type{" "}
                  <span className="font-semibold text-foreground select-all">
                    {formToDelete?.name}
                  </span>{" "}
                  to confirm
                </Label>
                <Input
                  id="delete-form-confirm-input"
                  value={deleteConfirmName}
                  onChange={(event) => setDeleteConfirmName(event.target.value)}
                  placeholder={formToDelete?.name ?? "Form name"}
                  autoComplete="off"
                  autoFocus
                  disabled={busyFormId !== null}
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeDeleteDialog}
                  disabled={busyFormId !== null}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!canConfirmDelete || busyFormId !== null}
                >
                  {busyFormId !== null ? "Deleting..." : "Delete form"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
