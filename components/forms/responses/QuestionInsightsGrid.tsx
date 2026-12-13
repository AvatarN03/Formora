"use client";

import { useMemo, useState } from "react";
import { Inbox, Search } from "lucide-react";

import {
  CHOICE_FIELD_TYPES,
  type ResponseInsight,
} from "@/lib/response-analytics";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

export default function QuestionInsightsGrid({
  insights,
  totalSubmissions,
  isPublished,
}: {
  insights: ResponseInsight[];
  totalSubmissions: number;
  isPublished: boolean;
}) {
  const [query, setQuery] = useState("");

  const filteredInsights = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return insights;
    return insights.filter(
      (item) =>
        item.label.toLowerCase().includes(trimmed) ||
        item.type.toLowerCase().includes(trimmed),
    );
  }, [insights, query]);

  if (totalSubmissions === 0) {
    return (
      <div className="rounded-2xl border border-border/60 bg-card/60 px-6 py-20 text-center shadow-xs">
        <Inbox className="mx-auto size-8 text-muted-foreground" />
        <h2 className="mt-4 text-base font-semibold">No question insights yet</h2>
        <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
          {isPublished
            ? "Per-question breakdowns will appear once responses start arriving."
            : "Publish this form from the builder to collect responses and inspect question metrics."}
        </p>
      </div>
    );
  }

  if (insights.length === 0) {
    return (
      <div className="rounded-2xl border border-border/60 bg-card/60 px-6 py-16 text-center shadow-xs">
        <Inbox className="mx-auto size-8 text-muted-foreground" />
        <h2 className="mt-4 text-base font-semibold">No interactive fields</h2>
        <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
          Add input or choice fields in the builder to see per-question analytics here.
        </p>
      </div>
    );
  }

  return (
    <section>
      <div className="flex flex-col gap-3 border-b border-border/50 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
            Response overview
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">
            Question insights
          </h2>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
            {filteredInsights.length} of {insights.length} question
            {insights.length === 1 ? "" : "s"} · {totalSubmissions.toLocaleString()} submission
            {totalSubmissions === 1 ? "" : "s"}
          </p>
          {insights.length > 6 ? (
            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter questions..."
                aria-label="Filter questions"
                className="h-8 rounded-lg border-border/70 bg-card/80 pl-8 text-xs"
              />
            </div>
          ) : null}
        </div>
      </div>

      {filteredInsights.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-border/60 bg-card/60 px-6 py-14 text-center shadow-xs">
          <Search className="mx-auto size-6 text-muted-foreground" />
          <h3 className="mt-3 text-sm font-semibold">No matching questions</h3>
          <p className="mx-auto mt-1 max-w-xs text-xs text-muted-foreground">
            Nothing matched &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="mt-3 font-mono text-xs text-primary underline underline-offset-4 hover:opacity-80"
          >
            Clear filter
          </button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredInsights.map((insight) => {
            const originalIndex = insights.indexOf(insight);
            const isChoice = CHOICE_FIELD_TYPES.has(insight.type);
            const isRating = insight.type === "RatingField";
            const isNumber = insight.type === "NumberField";

            return (
              <article
                key={insight.id}
                className="flex flex-col justify-between rounded-2xl border border-border/60 bg-card/75 p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">
                        <span className="mr-2 font-mono text-[10px] text-primary">
                          {String(originalIndex + 1).padStart(2, "0")}
                        </span>
                        {insight.label}
                      </p>
                      <p className="mt-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                        {insight.answered.toLocaleString()} of{" "}
                        {insight.total.toLocaleString()} answered ({insight.answerRate}%)
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-muted px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                      {insight.type.replace("Field", "")}
                    </span>
                  </div>

                  {isChoice && insight.distribution.length > 0 ? (
                    <div className="mt-5 space-y-3">
                      {insight.distribution.slice(0, 5).map((item) => (
                        <div key={item.label}>
                          <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                            <span className="truncate text-muted-foreground">
                              {item.label}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] tabular-nums text-foreground">
                              {item.count} ({item.percent}%)
                            </span>
                          </div>
                          <Progress
                            value={item.count > 0 ? Math.max(4, item.percent) : 0}
                            aria-label={`${item.label} selections`}
                            className="gap-0 [&_[data-slot=progress-track]]:h-1.5"
                          />
                        </div>
                      ))}
                      {insight.distribution.length > 5 ? (
                        <p className="pt-1 text-[11px] text-muted-foreground">
                          Showing top 5 of {insight.distribution.length} choices.
                        </p>
                      ) : null}
                    </div>
                  ) : isRating && insight.average !== undefined ? (
                    <div className="mt-5 space-y-3">
                      <div className="flex items-end justify-between gap-4 border-b border-border/50 pb-3">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                            Average
                          </p>
                          <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
                            {insight.average.toFixed(1)}
                            <span className="ml-1 text-xs font-normal text-muted-foreground">
                              / {insight.maxRating ?? 5}
                            </span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                            Range
                          </p>
                          <p className="mt-1 font-mono text-sm font-medium tabular-nums text-foreground">
                            {insight.range}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        {insight.distribution.map((item) => (
                          <div key={item.label} className="flex items-center gap-2 text-xs">
                            <span className="w-6 shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">
                              {item.label}★
                            </span>
                            <Progress
                              value={item.count > 0 ? Math.max(4, item.percent) : 0}
                              aria-label={`Rating ${item.label}`}
                              className="flex-1 gap-0 [&_[data-slot=progress-track]]:h-1.5"
                            />
                            <span className="w-12 shrink-0 text-right font-mono text-[10px] tabular-nums text-foreground">
                              {item.count}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : isNumber && insight.average !== undefined ? (
                    <div className="mt-5 flex items-end justify-between gap-4">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          Average
                        </p>
                        <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
                          {insight.average.toFixed(1)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          Range
                        </p>
                        <p className="mt-1 font-mono text-sm font-medium tabular-nums text-foreground">
                          {insight.range}
                        </p>
                      </div>
                    </div>
                  ) : insight.recentSamples.length > 0 ? (
                    <div className="mt-5 space-y-2">
                      {insight.dateRange ? (
                        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          Span · {insight.dateRange}
                        </p>
                      ) : null}
                      <ul className="space-y-1.5">
                        {insight.recentSamples.map((sample, sampleIndex) => (
                          <li
                            key={`${insight.id}-sample-${sampleIndex}`}
                            className="truncate rounded-lg border border-border/50 bg-muted/35 px-3 py-2 text-xs text-foreground/90"
                            title={sample}
                          >
                            {sample}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="mt-5 rounded-xl border border-dashed border-border/70 bg-muted/30 px-3 py-3 text-xs text-muted-foreground">
                      No answers recorded yet
                    </div>
                  )}
                </div>

                {isChoice && insight.distribution[0]?.count > 0 ? (
                  <p className="mt-4 border-t border-border/50 pt-3 text-[11px] text-muted-foreground">
                    Top choice:{" "}
                    <span className="font-medium text-foreground">
                      {insight.distribution[0].label}
                    </span>
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
