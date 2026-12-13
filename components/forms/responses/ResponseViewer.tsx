"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  FileText,
  MapPin,
  Search,
  Star,
} from "lucide-react";

import {
  formatResponseValue,
  getPaginationItems,
  isAnsweredValue,
} from "@/lib/response-analytics";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type ResponseViewerColumn = {
  id: string;
  label: string;
  type: string;
};

export type ResponseViewerRecord = {
  id: number;
  values: Record<string, unknown>;
  createdAt: string;
  locationGroup: string;
};

const PAGE_SIZE = 10;
const emptySubscribe = () => () => {};

function formatTimestamp(iso: string, useUtc: boolean) {
  return new Date(iso).toLocaleString(
    "en-US",
    useUtc
      ? {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
          timeZone: "UTC",
        }
      : {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        },
  );
}

function renderAnswerValue(column: ResponseViewerColumn, rawValue: unknown) {
  if (!isAnsweredValue(rawValue)) {
    return <span className="italic text-muted-foreground/70">No answer</span>;
  }

  const formatted = formatResponseValue(rawValue, "No answer");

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
        className="inline-flex items-center gap-1.5 text-primary underline underline-offset-4 break-all hover:opacity-80"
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
        className="text-primary underline underline-offset-4 break-all hover:opacity-80"
      >
        {formatted}
      </a>
    );
  }

  if (column.type === "RatingField") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 font-mono text-xs font-medium text-foreground">
        <Star className="size-3 fill-primary text-primary" />
        <span>{formatted}</span>
      </span>
    );
  }

  return formatted;
}

export default function ResponseViewer({
  columns,
  submissions,
  locationOptions,
}: {
  columns: ResponseViewerColumn[];
  submissions: ResponseViewerRecord[];
  locationOptions: string[];
}) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const parsedResponses = useMemo(() => {
    const totalCount = submissions.length;

    return submissions.map((submission, index) => {
      const values = submission.values;
      const answeredCount = columns.filter((column) =>
        isAnsweredValue(values[column.id]),
      ).length;
      const answerSummary = columns
        .map((column) => formatResponseValue(values[column.id], ""))
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return {
        ...submission,
        answeredCount,
        responseNumber: totalCount - index,
        searchable: `${submission.locationGroup.toLowerCase()} ${answerSummary}`,
      };
    });
  }, [submissions, columns]);

  const filteredResponses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const matches = parsedResponses.filter((response) => {
      if (locationFilter !== "all" && response.locationGroup !== locationFilter) {
        return false;
      }
      if (query && !response.searchable.includes(query)) {
        return false;
      }
      return true;
    });

    return sortOrder === "newest" ? matches : [...matches].reverse();
  }, [parsedResponses, locationFilter, searchQuery, sortOrder]);

  const pageCount = Math.max(1, Math.ceil(filteredResponses.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageResponses = filteredResponses.slice(pageStart, pageStart + PAGE_SIZE);
  const paginationItems = getPaginationItems(currentPage, pageCount);

  const selectedIndex =
    selectedId === null
      ? -1
      : filteredResponses.findIndex((item) => item.id === selectedId);
  const selectedResponse = selectedIndex >= 0 ? filteredResponses[selectedIndex] : null;
  const hasFilters = searchQuery.trim().length > 0 || locationFilter !== "all";

  return (
    <section>
      <div className="flex flex-col gap-1 border-b border-border/50 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
            Response inbox
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">
            Individual responses
          </h2>
        </div>
        <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
          {filteredResponses.length === submissions.length
            ? `${submissions.length.toLocaleString()} response${submissions.length === 1 ? "" : "s"}`
            : `${filteredResponses.length.toLocaleString()} of ${submissions.length.toLocaleString()} shown`}
        </p>
      </div>

      {/* Filter & search toolbar */}
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Search answers or location..."
            aria-label="Search responses"
            className="h-9 rounded-lg border-border/70 bg-card/80 pl-8 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {locationOptions.length > 1 ? (
            <Select
              value={locationFilter}
              onValueChange={(value) => {
                setLocationFilter(value ?? "all");
                setPage(1);
              }}
            >
              <SelectTrigger
                size="sm"
                className="h-9 w-full min-w-44 rounded-lg border-transparent bg-primary px-3 text-xs font-medium text-primary-foreground shadow-2xs transition-colors hover:bg-primary/90 focus-visible:border-primary focus-visible:ring-primary/30 sm:w-auto dark:bg-primary dark:hover:bg-primary/90 [&_svg]:text-primary-foreground"
                aria-label="Filter by location"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <MapPin className="size-3.5 shrink-0" />
                  <SelectValue>
                    {locationFilter === "all" ? "All locations" : locationFilter}
                  </SelectValue>
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All locations</SelectItem>
                {locationOptions.map((location) => (
                  <SelectItem key={location} value={location}>
                    {location}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSortOrder((prev) => (prev === "newest" ? "oldest" : "newest"));
              setPage(1);
            }}
            className="h-9 gap-1.5 rounded-lg border-border/70 bg-card/80 px-3 text-xs"
          >
            <ArrowDownUp className="size-3.5 text-muted-foreground" />
            <span>{sortOrder === "newest" ? "Newest first" : "Oldest first"}</span>
          </Button>
        </div>
      </div>

      {filteredResponses.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-border/60 bg-card/60 px-6 py-14 text-center shadow-xs">
          <Search className="mx-auto size-6 text-muted-foreground" />
          <h3 className="mt-3 text-sm font-semibold text-foreground">
            No matching responses
          </h3>
          <p className="mx-auto mt-1 max-w-xs text-xs text-muted-foreground">
            Try adjusting your search text or location filter.
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setLocationFilter("all");
                setPage(1);
              }}
              className="mt-3 font-mono text-xs text-primary underline underline-offset-4 hover:opacity-80"
            >
              Reset filters
            </button>
          ) : null}
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-2xl border border-border/60 bg-card/70 shadow-xs">
          <Table>
            <TableHeader className="bg-muted/25 [&_tr]:border-border/50">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-16 font-mono text-[10px] uppercase tracking-[0.12em]">
                  #
                </TableHead>
                <TableHead className="font-mono text-[10px] uppercase tracking-[0.12em]">
                  Submitted
                </TableHead>
                <TableHead className="font-mono text-[10px] uppercase tracking-[0.12em]">
                  Location
                </TableHead>
                <TableHead className="font-mono text-[10px] uppercase tracking-[0.12em]">
                  Answered
                </TableHead>
                <TableHead className="text-right font-mono text-[10px] uppercase tracking-[0.12em]">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageResponses.map((response) => (
                <TableRow
                  key={response.id}
                  className="cursor-pointer border-border/50 transition-colors hover:bg-muted/25"
                  onClick={() => setSelectedId(response.id)}
                >
                  <TableCell className="font-mono text-xs tabular-nums text-primary">
                    {String(response.responseNumber).padStart(2, "0")}
                  </TableCell>
                  <TableCell className="text-xs tabular-nums text-muted-foreground">
                    {formatTimestamp(response.createdAt, !mounted)}
                  </TableCell>
                  <TableCell className="max-w-48 truncate text-xs text-muted-foreground">
                    {response.locationGroup}
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                    {response.answeredCount} of {columns.length}
                  </TableCell>
                  <TableCell className="text-right">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedId(response.id);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow-2xs transition-colors hover:bg-primary/90"
                    >
                      <Eye className="size-3.5" />
                      <span className="hidden sm:inline">View response</span>
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {pageCount > 1 ? (
        <Pagination className="mt-4">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                aria-disabled={currentPage === 1}
                className={currentPage === 1 ? "pointer-events-none opacity-50" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  setPage((value) => Math.max(1, value - 1));
                }}
              />
            </PaginationItem>
            {paginationItems.map((item, idx) =>
              item === "ellipsis" ? (
                <PaginationItem key={`ellipsis-${idx}`}>
                  <PaginationEllipsis />
                </PaginationItem>
              ) : (
                <PaginationItem key={item}>
                  <PaginationLink
                    href="#"
                    isActive={item === currentPage}
                    onClick={(event) => {
                      event.preventDefault();
                      setPage(item);
                    }}
                  >
                    {item}
                  </PaginationLink>
                </PaginationItem>
              ),
            )}
            <PaginationItem>
              <PaginationNext
                href="#"
                aria-disabled={currentPage === pageCount}
                className={
                  currentPage === pageCount ? "pointer-events-none opacity-50" : undefined
                }
                onClick={(event) => {
                  event.preventDefault();
                  setPage((value) => Math.min(pageCount, value + 1));
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      ) : null}

      <Sheet
        open={selectedResponse !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <SheetContent side="right" className="w-full sm:max-w-xl">
          {selectedResponse ? (
            <>
              <SheetHeader className="border-b border-border/60 px-5 py-5 sm:px-6">
                <div className="flex items-center justify-between gap-3 pr-8">
                  <SheetTitle className="flex items-center gap-2 font-semibold">
                    <FileText className="size-4 text-primary" />
                    <span>
                      Response #{String(selectedResponse.responseNumber).padStart(2, "0")}
                    </span>
                  </SheetTitle>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      disabled={selectedIndex <= 0}
                      onClick={() => {
                        if (selectedIndex > 0) {
                          setSelectedId(filteredResponses[selectedIndex - 1].id);
                        }
                      }}
                      aria-label="Previous response"
                      title="Previous response"
                    >
                      <ChevronLeft className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      disabled={selectedIndex >= filteredResponses.length - 1}
                      onClick={() => {
                        if (selectedIndex < filteredResponses.length - 1) {
                          setSelectedId(filteredResponses[selectedIndex + 1].id);
                        }
                      }}
                      aria-label="Next response"
                      title="Next response"
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                </div>
                <SheetDescription className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <span className="tabular-nums">
                    {formatTimestamp(selectedResponse.createdAt, !mounted)}
                  </span>
                  <span>·</span>
                  <span>{selectedResponse.locationGroup}</span>
                  <span>·</span>
                  <span className="font-mono tabular-nums">
                    {selectedResponse.answeredCount} of {columns.length} answered
                  </span>
                </SheetDescription>
              </SheetHeader>

              <ScrollArea className="min-h-0 flex-1">
                <div className="space-y-3 px-5 py-5 sm:px-6">
                  {columns.map((column, fieldIndex) => (
                    <div
                      key={column.id}
                      className="rounded-xl border border-border/60 bg-card/60 p-4"
                    >
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                        {String(fieldIndex + 1).padStart(2, "0")} · {column.label}
                      </p>
                      <div className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                        {renderAnswerValue(column, selectedResponse.values[column.id])}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </section>
  );
}
