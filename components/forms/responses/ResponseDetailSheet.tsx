"use client";

import { useState } from "react";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Star,
} from "lucide-react";

import { useIsMobile } from "@/hooks/use-mobile";

import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import {
  formatResponseTimestamp,
  formatResponseValue,
  isAnsweredValue,
} from "@/lib/response-analytics";
import { cn } from "@/lib/utils";

import type { ResponseViewerColumn } from "./ResponseViewer";

export type ResponseDetailRecord = {
  id: number;
  values: Record<string, unknown>;
  createdAt: string;
  locationGroup: string;
  answeredCount: number;
  responseNumber: number;
};

const FIELD_TYPE_LABELS: Record<string, string> = {
  TextField: "Text",
  TextArea: "Long text",
  EmailField: "Email",
  PhoneField: "Phone",
  URLField: "URL",
  RatingField: "Rating",
  DatePicker: "Date",
  Select: "Select",
  NumberField: "Number",
  Checkbox: "Checkbox",
  Radio: "Radio",
};

function renderAnswerValue(column: ResponseViewerColumn, rawValue: unknown) {
  if (!isAnsweredValue(rawValue)) {
    return (
      <span className="font-normal text-muted-foreground/55">
        — <span className="ml-1 font-mono text-[11px] uppercase tracking-widest">Unanswered</span>
      </span>
    );
  }

  const formatted = formatResponseValue(rawValue, "—");

  if (
    column.type === "URLField" &&
    typeof rawValue === "string" &&
    (rawValue.startsWith("http://") || rawValue.startsWith("https://"))
  ) {
    return (
      <a
        href={rawValue}
        target="_blank"
        rel="noreferrer"
        className="inline-flex max-w-full items-center gap-1.5 text-primary underline decoration-primary decoration-1 underline-offset-4 break-all transition-opacity hover:opacity-75"
      >
        <span>{formatted}</span>
        <ExternalLink className="size-3.5 shrink-0" />
      </a>
    );
  }

  if (column.type === "EmailField" && typeof rawValue === "string") {
    return (
      <a
        href={`mailto:${rawValue}`}
        className="text-primary underline decoration-primary decoration-1 underline-offset-4 break-all transition-opacity hover:opacity-75"
      >
        {formatted}
      </a>
    );
  }

  if (column.type === "RatingField") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-0.5 font-mono text-xs font-semibold text-primary-foreground tabular-nums">
        <Star className="size-3 fill-current" />
        <span>{formatted}</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        column.type === "NumberField" ||
          column.type === "PhoneField" ||
          column.type === "DatePicker"
          ? "tabular-nums"
          : undefined,
      )}
    >
      {formatted}
    </span>
  );
}

function CopyAnswerButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable in insecure contexts.
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Copied" : "Copy answer"}
      title={copied ? "Copied" : "Copy answer"}
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none",
        "hover:bg-primary hover:text-primary-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-primary/50",
        copied
          ? "bg-primary text-primary-foreground opacity-100"
          : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100",
      )}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
    </button>
  );
}

function ResponseNavigationControls({
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
}: {
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <ButtonGroup className="shrink-0">
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        disabled={!hasPrevious}
        onClick={onPrevious}
        aria-label="Previous response"
        title="Previous response"
        className="size-8 rounded-l-lg border-input bg-card text-foreground hover:border-primary/40 hover:bg-primary hover:text-primary-foreground dark:bg-secondary dark:hover:bg-primary dark:hover:text-primary-foreground"
      >
        <ChevronLeft className="size-4" />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        disabled={!hasNext}
        onClick={onNext}
        aria-label="Next response"
        title="Next response"
        className="size-8 rounded-r-lg border-input bg-card text-foreground hover:border-primary/40 hover:bg-primary hover:text-primary-foreground dark:bg-secondary dark:hover:bg-primary dark:hover:text-primary-foreground"
      >
        <ChevronRight className="size-4" />
      </Button>
    </ButtonGroup>
  );
}

function ResponseMetaGrid({
  response,
  totalColumns,
  useUtc,
}: {
  response: ResponseDetailRecord;
  totalColumns: number;
  useUtc: boolean;
}) {
  const isComplete = totalColumns > 0 && response.answeredCount >= totalColumns;

  return (
    <div className="grid grid-cols-2 border-y border-border sm:grid-cols-3">
      <div className="border-r border-b border-border px-5 py-3 sm:border-b-0 sm:px-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          Submitted
        </p>
        <p className="mt-1 truncate text-xs font-medium tabular-nums text-foreground">
          {formatResponseTimestamp(response.createdAt, useUtc)}
        </p>
      </div>

      <div className="border-b border-border px-5 py-3 sm:border-r sm:border-b-0 sm:px-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          Location
        </p>
        <p className="mt-1 truncate text-xs font-medium text-foreground">
          {response.locationGroup}
        </p>
      </div>

      <div
        className={cn(
          "col-span-2 flex items-center justify-between px-5 py-2.5 sm:col-span-1 sm:block sm:px-6 sm:py-3",
          isComplete ? "bg-primary text-primary-foreground" : "bg-muted/30",
        )}
      >
        <p
          className={cn(
            "font-mono text-[10px] uppercase tracking-[0.14em]",
            isComplete ? "text-primary-foreground/80" : "text-muted-foreground",
          )}
        >
          Answered
        </p>
        <p className="font-mono text-xs font-semibold tabular-nums sm:mt-1">
          {response.answeredCount} / {totalColumns}
        </p>
      </div>
    </div>
  );
}

function ResponseAnswerList({
  response,
  columns,
}: {
  response: ResponseDetailRecord;
  columns: ResponseViewerColumn[];
}) {
  return (
    <ScrollArea className="min-h-0 flex-1 bg-background">
      <div className="divide-y divide-border">
        {columns.map((column, fieldIndex) => {
          const rawValue = response.values[column.id];
          const answered = isAnsweredValue(rawValue);
          const typeLabel = FIELD_TYPE_LABELS[column.type] ?? "Field";
          const copyText = answered ? formatResponseValue(rawValue, "") : "";
          const isLongText = column.type === "TextArea";

          return (
            <article
              key={column.id}
              className="group relative flex items-start gap-4 px-5 py-5 transition-colors duration-150 hover:bg-muted/35 sm:px-6"
            >
              {/* Crisp solid orange hover rail */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-primary opacity-0 transition-opacity duration-150 group-hover:opacity-100"
              />

              {/* Index column */}
              <span
                className={cn(
                  "mt-0.5 w-7 shrink-0 font-mono text-xs font-semibold tabular-nums transition-colors duration-150",
                  answered
                    ? "text-primary"
                    : "text-muted-foreground/50 group-hover:text-muted-foreground",
                )}
              >
                {String(fieldIndex + 1).padStart(2, "0")}
              </span>

              {/* Question + Answer column */}
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="wrap-break-word text-xs font-medium tracking-[0.02em] text-muted-foreground">
                      {column.label}
                    </h3>
                    <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground/60">
                      {typeLabel}
                    </span>
                  </div>

                  {copyText ? (
                    <CopyAnswerButton
                      key={`${response.id}-${column.id}`}
                      value={copyText}
                    />
                  ) : null}
                </div>

                <div
                  className={cn(
                    "mt-3 wrap-break-word whitespace-pre-wrap text-foreground",
                    isLongText
                      ? "text-sm font-normal leading-relaxed"
                      : "text-base font-semibold leading-snug tracking-[-0.01em]",
                  )}
                >
                  {renderAnswerValue(column, rawValue)}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </ScrollArea>
  );
}

export default function ResponseDetailSheet({
  response,
  columns,
  useUtc,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
  onClose,
}: {
  response: ResponseDetailRecord | null;
  columns: ResponseViewerColumn[];
  useUtc: boolean;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onClose: () => void;
}) {
  const isMobile = useIsMobile();
  const isOpen = response !== null;

  const handleOpenChange = (open: boolean) => {
    if (!open) onClose();
  };

  if (isMobile) {
    return (
      <Drawer
        open={isOpen}
        onOpenChange={handleOpenChange}
        showSwipeHandle
        swipeDirection="down"
      >
        <DrawerContent className="rounded-t-2xl rounded-b-none border-x-0 border-t-4 border-b-0 border-t-primary bg-background [--drawer-content-max-height:85dvh] [--drawer-inset:0px]">
          {response ? (
            <>
              <DrawerHeader className="px-5 pt-3 pb-4 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
                <div className="flex items-center justify-between gap-3">
                  <DrawerTitle className="flex items-center gap-2.5 text-xl font-bold tracking-[-0.03em] text-foreground">
                    <span>Response</span>
                    <span className="font-mono text-primary tabular-nums">
                      #{String(response.responseNumber).padStart(2, "0")}
                    </span>
                  </DrawerTitle>
                  <ResponseNavigationControls
                    hasPrevious={hasPrevious}
                    hasNext={hasNext}
                    onPrevious={onPrevious}
                    onNext={onNext}
                  />
                </div>
                <DrawerDescription className="sr-only">
                  Submitted response details and answers
                </DrawerDescription>
              </DrawerHeader>

              <ResponseMetaGrid
                response={response}
                totalColumns={columns.length}
                useUtc={useUtc}
              />

              <ResponseAnswerList response={response} columns={columns} />
            </>
          ) : null}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Sheet open={isOpen} onOpenChange={handleOpenChange}>
      <SheetContent
        side="right"
        className="border-t-4 border-l border-t-primary border-l-border bg-background data-[side=right]:w-full data-[side=right]:sm:max-w-none data-[side=right]:md:w-[42%] data-[side=right]:lg:w-[35%] data-[side=right]:lg:min-w-105 data-[side=right]:xl:max-w-2xl"
      >
        {response ? (
          <>
            <SheetHeader className="px-5 pt-5 pb-4 sm:px-6">
              <div className="flex items-center justify-between gap-3 pr-9">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    Submission
                  </p>
                  <SheetTitle className="mt-0.5 flex items-baseline gap-2 text-2xl font-bold tracking-[-0.03em] text-foreground">
                    <span>Response</span>
                    <span className="font-mono text-primary tabular-nums">
                      #{String(response.responseNumber).padStart(2, "0")}
                    </span>
                  </SheetTitle>
                </div>
                <ResponseNavigationControls
                  hasPrevious={hasPrevious}
                  hasNext={hasNext}
                  onPrevious={onPrevious}
                  onNext={onNext}
                />
              </div>
              <SheetDescription className="sr-only">
                Submitted response details and answers
              </SheetDescription>
            </SheetHeader>

            <ResponseMetaGrid
              response={response}
              totalColumns={columns.length}
              useUtc={useUtc}
            />

            <ResponseAnswerList response={response} columns={columns} />
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
