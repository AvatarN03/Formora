import Link from "next/link";
import { notFound } from "next/navigation";

import { auth } from "@clerk/nextjs/server";
import { CalendarOff, Clock, Inbox, Pencil, ShieldCheck } from "lucide-react";

import PublicFormLinkActions from "@/components/forms/actions/PublicFormLinkActions";
import ActivityTrendChart from "@/components/forms/responses/ActivityTrendChart";
import ExportResponsesMenu from "@/components/forms/responses/ExportResponsesMenu";
import MobileResponseActionsMenu from "@/components/forms/responses/MobileResponseActionsMenu";
import ResponsesWorkspace from "@/components/forms/responses/ResponsesWorkspace";
import { AutoRefresh } from "@/components/shared/auto-refresh";
import { buttonVariants } from "@/components/ui/button";

import {
  formatExpiryDateTime,
  formatExpirySummary,
  getFormLifecycleStatus,
} from "@/lib/form-expiry";
import { computeFormRates } from "@/lib/form-metrics";
import { getFormMetadataById, getFormResponses } from "@/lib/form-queries";
import { formatFormPageTitle } from "@/lib/metadata";
import {
  getResponseColumns,
  getResponseInsights,
  mergeHistoricalResponseColumns,
  parseResponse,
} from "@/lib/response-analytics";

import type { Metadata } from "next";
import type { ResponsesTab } from "@/components/forms/responses/ResponsesWorkspace";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const form = await getFormMetadataById(id);

  return {
    title: formatFormPageTitle(form?.name ?? "", "Responses"),
  };
}

const POLICY_LABELS = {
  ONE_PER_BROWSER: "One per browser",
  ONE_PER_IP: "One per IP",
  UNLIMITED: "Unlimited",
} as const;

function parseTabParam(tab?: string): ResponsesTab {
  if (tab === "questions" || tab === "responses") {
    return tab;
  }
  return "overview";
}

export default async function FormResponsesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  let form;
  try {
    form = await getFormResponses(id);
  } catch (error) {
    if (error instanceof Error && error.message === "Form not found") {
      notFound();
    }
    throw error;
  }

  const baseColumns = getResponseColumns(form.content);
  const responses = form.formSubmissions.map((submission) =>
    parseResponse(submission.content),
  );
  const columns = mergeHistoricalResponseColumns(
    baseColumns,
    responses,
    form.draftContent,
  );
  const insights = getResponseInsights(columns, responses);

  const totalSubmissions = form.totalSubmissionCount;
  const loadedSubmissionCount = form.formSubmissions.length;
  const rates = computeFormRates(form.visits, totalSubmissions);
  const uniqueNetworks = new Set(
    form.formSubmissions
      .map((submission) => submission.ipHash)
      .filter((hash): hash is string => Boolean(hash)),
  ).size;

  const locationGroups = new Set<string>();
  const allLocationLabels = new Set<string>();
  const responseRecords = form.formSubmissions.map((submission, index) => {
    if (submission.locationLabel) {
      locationGroups.add(submission.locationLabel);
    }
    const locationGroup = submission.locationLabel ?? "Location unavailable";
    allLocationLabels.add(locationGroup);

    const parsed = responses[index] ?? {};
    const values: Record<string, unknown> = {};
    for (const column of columns) {
      if (column.id in parsed && parsed[column.id] !== undefined) {
        values[column.id] = parsed[column.id];
      }
    }

    return {
      id: submission.id,
      values,
      createdAt: submission.createdAt.toISOString(),
      locationGroup,
    };
  });
  const locationOptions = [...allLocationLabels].sort((a, b) => a.localeCompare(b));
  const submissionDates = responseRecords.map((record) => record.createdAt);
  const initialNowIso = new Date().toISOString();
  const latestSubmission = form.formSubmissions[0]?.createdAt ?? null;
  const policyLabel = POLICY_LABELS[form.responsePolicy ?? "ONE_PER_BROWSER"];
  const lifecycleStatus = getFormLifecycleStatus(form);
  const isLive = lifecycleStatus === "live";
  const isExpired = lifecycleStatus === "expired";
  const initialTab = parseTabParam(tab);

  const overviewContent = (
    <>
      {/* 2x2 Swiss Bento KPI Grid with subtle project-theme cross divider */}
      <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-border/60 bg-card/85 shadow-xs sm:grid-cols-2">
        <div className="border-b border-primary/25 px-5 py-4 sm:border-r">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Responses
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
            {totalSubmissions.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {form.isTruncated
              ? `Showing latest ${loadedSubmissionCount.toLocaleString()} of ${totalSubmissions.toLocaleString()} submissions`
              : latestSubmission
                ? `Latest ${latestSubmission.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    timeZone: "UTC",
                  })}`
                : "Awaiting first submission"}
          </p>
        </div>

        <div className="border-b border-primary/25 px-5 py-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Visits
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
            {form.visits.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Public form views</p>
        </div>

        <div className="border-b border-primary/25 px-5 py-4 sm:border-b-0 sm:border-r">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Completion
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
            {form.visits > 0 ? `${rates.completionRate.toFixed(1)}%` : "0%"}
          </p>
          <p className="mt-1 text-xs tabular-nums text-muted-foreground">
            {form.visits > 0
              ? `${rates.bounceRate.toFixed(1)}% bounce rate`
              : "No visits recorded yet"}
          </p>
        </div>

        <div className="px-5 py-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Networks
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
            {uniqueNetworks.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {locationGroups.size.toLocaleString()} coarse location group
            {locationGroups.size === 1 ? "" : "s"} · IPs hashed
          </p>
        </div>
      </div>

      {totalSubmissions > 0 ? (
        <ActivityTrendChart
          submissionDates={submissionDates}
          initialNowIso={initialNowIso}
        />
      ) : (
        <div className="rounded-2xl border border-border/60 bg-card/60 px-6 py-16 text-center shadow-xs">
          <Inbox className="mx-auto size-8 text-muted-foreground" />
          <h2 className="mt-4 text-base font-semibold">No responses yet</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
            {isExpired
              ? "This form has expired and is no longer accepting new responses."
              : isLive
                ? "Responses will appear here after someone submits the published form."
                : "This form is still a draft. Publish it from the builder to start collecting responses."}
          </p>
        </div>
      )}
    </>
  );

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-background">
      <AutoRefresh />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-40 -z-10 size-130 rounded-full bg-primary/6 blur-[140px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -left-40 -z-10 size-115 rounded-full bg-orange-400/4 blur-[130px]"
      />

      <div className="mx-auto max-w-384 px-5 py-5 sm:px-6 lg:px-10 lg:py-8">
        {/* Persistent Header */}
        <div className="border-b border-border/60 pb-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {isLive ? (
                    <span className="inline-flex items-center gap-2 rounded-full border border-foreground/15 bg-foreground px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-background shadow-2xs dark:border-border dark:bg-background dark:text-foreground">
                      <span className="relative flex size-2" aria-hidden="true">
                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
                        <span className="relative inline-flex size-2 rounded-full bg-primary" />
                      </span>
                      <span>Live</span>
                    </span>
                  ) : isExpired ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-700 dark:text-amber-300">
                      <CalendarOff className="size-3" aria-hidden="true" />
                      <span>Expired</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                      <span
                        className="size-1.5 rounded-full bg-muted-foreground/60"
                        aria-hidden="true"
                      />
                      <span>Draft · paused</span>
                    </span>
                  )}

                  {form.published ? (
                    <span
                      title={
                        form.expiresAt
                          ? formatExpiryDateTime(form.expiresAt, { timeZone: "UTC" }) +
                            " UTC"
                          : "No automatic expiration"
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-card/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground"
                    >
                      <Clock className="size-3 text-foreground/70" />
                      <span>{formatExpirySummary(form.expiresAt)}</span>
                    </span>
                  ) : null}

                  <span className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-card/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    <ShieldCheck className="size-3 text-foreground/70" />
                    <span>{policyLabel}</span>
                    {form.responsePolicy !== "ONE_PER_IP" && form.rateLimitPerHour > 0 ? (
                      <span>· {form.rateLimitPerHour}/hr</span>
                    ) : null}
                  </span>
                </div>

                <MobileResponseActionsMenu
                  formId={form.id}
                  shareURL={form.shareURL}
                  published={form.published}
                  exportDisabled={totalSubmissions === 0}
                />
              </div>

              <h1 className="truncate text-2xl font-bold tracking-[-0.03em] sm:text-3xl">
                {form.name}
              </h1>

              {form.description ? (
                <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  {form.description}
                </p>
              ) : null}
            </div>

            <div className="hidden w-full flex-nowrap items-center justify-end gap-2 sm:flex lg:w-auto lg:shrink-0">
              {form.published ? (
                <PublicFormLinkActions shareURL={form.shareURL} />
              ) : null}
              <ExportResponsesMenu
                formId={form.id}
                disabled={totalSubmissions === 0}
              />
              <Link
                href={`/builder/${form.id}`}
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className:
                    "h-8 shrink-0 rounded-lg border-input bg-secondary px-3 text-xs font-medium text-secondary-foreground hover:bg-secondary/80",
                })}
              >
                <Pencil className="size-3.5" />
                <span>Edit form</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Tabbed Workspace: Overview | Questions | Responses */}
        <ResponsesWorkspace
          initialTab={initialTab}
          overviewContent={overviewContent}
          insights={insights}
          totalSubmissions={totalSubmissions}
          isPublished={form.published}
          columns={columns.map(({ id: columnId, label, type }) => ({
            id: columnId,
            label,
            type,
          }))}
          submissions={responseRecords}
          locationOptions={locationOptions}
        />
      </div>
    </main>
  );
}
