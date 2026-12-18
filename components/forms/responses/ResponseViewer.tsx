"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

import {
  ArrowDownUp,
  Eye,
  MapPin,
  Search,
} from "lucide-react";

import ResponseDetailSheet from "./ResponseDetailSheet";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  formatResponseTimestamp,
  formatResponseValue,
  getPaginationItems,
  isAnsweredValue,
} from "@/lib/response-analytics";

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
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-xs font-medium tabular-nums text-muted-foreground">
          {filteredResponses.length === submissions.length
            ? `${submissions.length.toLocaleString()} response${submissions.length === 1 ? "" : "s"}`
            : `${filteredResponses.length.toLocaleString()} of ${submissions.length.toLocaleString()} shown`}
        </p>
      </div>

      {/* Filter & search toolbar */}
      <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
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

        <div
          className={
            locationOptions.length > 1
              ? "grid grid-cols-[3fr_2fr] items-center gap-2 sm:flex"
              : "flex items-center justify-end gap-2"
          }
        >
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
                className="h-9 w-full min-w-0 rounded-lg border-transparent bg-primary px-3 text-xs font-medium text-primary-foreground shadow-2xs transition-colors hover:bg-primary/90 focus-visible:border-primary focus-visible:ring-primary/30 sm:w-auto sm:min-w-44 dark:bg-primary dark:hover:bg-primary/90 [&_svg]:text-primary-foreground"
                aria-label="Filter by location"
              >
                <span className="flex min-w-0 items-center gap-1.5 truncate">
                  <MapPin className="size-3.5 shrink-0" />
                  <SelectValue>
                    {locationFilter === "all" ? "All locations" : locationFilter}
                  </SelectValue>
                </span>
              </SelectTrigger>
              <SelectContent align="start" alignItemWithTrigger={false} className="w-auto min-w-48">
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
            className="h-9 w-full min-w-0 justify-center gap-1.5 rounded-lg border-border/70 bg-card/80 px-3 text-xs whitespace-nowrap sm:w-auto sm:shrink-0"
          >
            <ArrowDownUp className="size-3.5 text-muted-foreground" />
            <span className="sm:hidden">
              {sortOrder === "newest" ? "Newest" : "Oldest"}
            </span>
            <span className="hidden sm:inline">
              {sortOrder === "newest" ? "Newest first" : "Oldest first"}
            </span>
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
        <>
          {/* Mobile: Swiss card list (zero horizontal overflow) */}
          <div className="mt-4 space-y-2.5 sm:hidden">
            {pageResponses.map((response) => {
              const isComplete =
                columns.length > 0 && response.answeredCount >= columns.length;

              return (
                <button
                  key={response.id}
                  type="button"
                  onClick={() => setSelectedId(response.id)}
                  className="group block w-full overflow-hidden rounded-2xl border border-border bg-card/75 text-left transition-colors outline-none hover:border-primary active:bg-muted/40 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-primary">
                        #{String(response.responseNumber).padStart(2, "0")}
                      </span>
                      <span className="truncate text-xs tabular-nums text-muted-foreground">
                        {formatResponseTimestamp(response.createdAt, !mounted)}
                      </span>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary-foreground">
                      <Eye className="size-3" />
                      <span>View</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-[minmax(0,1fr)_auto] divide-x divide-border/70">
                    <div className="min-w-0 px-4 py-2.5">
                      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                        Location
                      </p>
                      <p className="mt-0.5 truncate text-xs font-medium text-foreground">
                        {response.locationGroup}
                      </p>
                    </div>
                    <div className="px-4 py-2.5 text-right">
                      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                        Answered
                      </p>
                      <p
                        className={
                          isComplete
                            ? "mt-0.5 font-mono text-xs font-semibold tabular-nums text-primary"
                            : "mt-0.5 font-mono text-xs font-semibold tabular-nums text-foreground"
                        }
                      >
                        {response.answeredCount} / {columns.length}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Tablet / Desktop: Table view */}
          <div className="mt-4 hidden overflow-hidden rounded-2xl border border-border/60 bg-card/70 shadow-xs sm:block">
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
                      {formatResponseTimestamp(response.createdAt, !mounted)}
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
                        className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow-2xs transition-colors outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      >
                        <Eye className="size-3.5" />
                        <span>View response</span>
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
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

      <ResponseDetailSheet
        response={selectedResponse}
        columns={columns}
        useUtc={!mounted}
        hasPrevious={selectedIndex > 0}
        hasNext={selectedIndex >= 0 && selectedIndex < filteredResponses.length - 1}
        onPrevious={() => {
          if (selectedIndex > 0) {
            setSelectedId(filteredResponses[selectedIndex - 1].id);
          }
        }}
        onNext={() => {
          if (selectedIndex >= 0 && selectedIndex < filteredResponses.length - 1) {
            setSelectedId(filteredResponses[selectedIndex + 1].id);
          }
        }}
        onClose={() => setSelectedId(null)}
      />
    </section>
  );
}
