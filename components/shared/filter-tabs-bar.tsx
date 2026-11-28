"use client";

import { Search, X } from "lucide-react";
import { cn } from "cn";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface FilterTabOption<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

interface FilterTabsBarProps<T extends string> {
  tabs: FilterTabOption<T>[];
  activeTab: T;
  onTabChange: (value: T) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  /** Filtered-result summary shown with the tabs on desktop and under the select on mobile. */
  summary?: string;
  /** Total count shown after the search field. */
  total?: number;
  className?: string;
}

/**
 * Shared filter toolbar: segmented tabs on desktop, a select on mobile,
 * plus a compact search field. Neutral and high-contrast so it reads as tooling.
 */
export function FilterTabsBar<T extends string>({
  tabs,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Search...",
  summary,
  total,
  className,
}: FilterTabsBarProps<T>) {
  const activeOption = tabs.find((tab) => tab.value === activeTab);
  const activeOptionLabel = activeOption
    ? typeof activeOption.count === "number"
      ? `${activeOption.label} (${activeOption.count})`
      : activeOption.label
    : undefined;

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-b border-border/60 bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5",
        className
      )}
    >
      {/* Desktop: segmented tabs + filtered summary */}
      <div className="hidden items-center gap-3 sm:flex">
        <Tabs
          value={activeTab}
          onValueChange={(val) => onTabChange(val as T)}
          className="w-auto"
        >
        <TabsList className="h-9 w-auto flex-nowrap gap-1 rounded-lg border border-border/60 bg-background p-1 shadow-2xs">
          {tabs.map((tab) => {
            const isActive = tab.value === activeTab;

            return (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className={cn(
                  "h-7 flex-initial gap-1.5 rounded-md border border-transparent px-3 text-xs font-medium text-muted-foreground transition-colors",
                  "not-data-active:hover:bg-muted/60 not-data-active:hover:text-foreground",
                  "data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground"
                )}
              >
                <span>{tab.label}</span>
                {typeof tab.count === "number" ? (
                  <span
                    className={cn(
                      "inline-flex min-w-4 items-center justify-center rounded px-1 font-mono text-[10px] leading-4 transition-colors",
                      isActive
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {tab.count}
                  </span>
                ) : null}
              </TabsTrigger>
            );
          })}
        </TabsList>
        </Tabs>
        {summary ? (
          <span className="shrink-0 font-mono text-[10px] font-medium tracking-[0.12em] text-muted-foreground/70 uppercase">
            {summary}
          </span>
        ) : null}
      </div>

      {/* Mobile: shadcn Select */}
      <div className="flex w-full flex-col gap-1.5 sm:hidden">
        <Select
          value={activeTab}
          onValueChange={(val) => {
            if (val !== null) onTabChange(val as T);
          }}
        >
          <SelectTrigger
            aria-label="Filter forms"
            className="h-9 w-full rounded-lg border-transparent bg-primary px-3 text-xs font-medium text-primary-foreground shadow-xs hover:bg-primary/90 focus-visible:border-primary focus-visible:ring-primary/30 dark:bg-primary dark:hover:bg-primary/90 [&_svg]:text-primary-foreground"
          >
            <SelectValue>{activeOptionLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent align="start" className="border-border/60 p-1 shadow-md ring-0">
            {tabs.map((tab) => (
              <SelectItem key={tab.value} value={tab.value} className="text-xs font-medium">
                {tab.label}
                {typeof tab.count === "number" ? ` (${tab.count})` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {summary ? (
          <span className="font-mono text-[10px] font-medium tracking-[0.12em] text-muted-foreground/70 uppercase">
            {summary}
          </span>
        ) : null}
      </div>

      <div className="relative w-full sm:w-72">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className="h-9 w-full rounded-lg border border-border/60 bg-background pr-8 pl-9 text-xs text-foreground shadow-2xs transition-colors placeholder:text-muted-foreground hover:border-border focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute top-1/2 right-2 inline-flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Clear search"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </div>
      {typeof total === "number" ? (
        <span className="hidden shrink-0 font-mono text-[10px] font-medium tracking-[0.12em] text-muted-foreground/70 uppercase sm:inline">
          {total} total
        </span>
      ) : null}
    </div>
  );
}
