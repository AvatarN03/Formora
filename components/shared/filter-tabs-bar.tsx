"use client";

import { Search, X } from "lucide-react";
import { cn } from "cn";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type FilterTabTone = "orange" | "emerald" | "slate";

export interface FilterTabOption<T extends string = string> {
  value: T;
  label: string;
  count?: number;
  tone?: FilterTabTone;
}

interface FilterTabsBarProps<T extends string> {
  tabs: FilterTabOption<T>[];
  activeTab: T;
  onTabChange: (value: T) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  className?: string;
}

const ACTIVE_TAB_TONE_STYLES: Record<FilterTabTone, string> = {
  orange:
    "data-active:border-orange-500/50 data-active:bg-orange-500/15 data-active:text-orange-700 dark:data-active:border-orange-400/45 dark:data-active:bg-orange-500/20 dark:data-active:text-orange-300 data-active:shadow-xs",
  emerald:
    "data-active:border-emerald-500/50 data-active:bg-emerald-500/15 data-active:text-emerald-700 dark:data-active:border-emerald-400/45 dark:data-active:bg-emerald-500/20 dark:data-active:text-emerald-300 data-active:shadow-xs",
  slate:
    "data-active:border-slate-500/50 data-active:bg-slate-500/15 data-active:text-slate-800 dark:data-active:border-slate-400/45 dark:data-active:bg-slate-500/25 dark:data-active:text-slate-100 data-active:shadow-xs",
};

const ACTIVE_COUNT_TONE_STYLES: Record<FilterTabTone, string> = {
  orange: "bg-orange-500/20 text-orange-700 dark:bg-orange-500/25 dark:text-orange-200",
  emerald: "bg-emerald-500/20 text-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-200",
  slate: "bg-slate-500/20 text-slate-800 dark:bg-slate-400/25 dark:text-slate-100",
};

/**
 * Shared filter toolbar combining status tabs and a high-visibility search input.
 */
export function FilterTabsBar<T extends string>({
  tabs,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Search...",
  className,
}: FilterTabsBarProps<T>) {
  return (
    <div
      className={cn(
        "relative flex flex-col gap-3 border-b border-border/70 bg-slate-100/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4 dark:bg-slate-900/75",
        "bg-[radial-gradient(rgba(100,116,139,0.18)_1px,transparent_1px)] [background-size:14px_14px]",
        className
      )}
    >
      <Tabs
        value={activeTab}
        onValueChange={(val) => onTabChange(val as T)}
        className="w-full sm:w-auto"
      >
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-xl border border-border/80 bg-background/85 p-1 shadow-2xs sm:h-11 sm:w-auto sm:flex-nowrap dark:bg-slate-950/75">
          {tabs.map((tab) => {
            const tone = tab.tone ?? "orange";
            const isActive = tab.value === activeTab;

            return (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className={cn(
                  "h-9 flex-1 rounded-lg border border-transparent px-3.5 text-sm font-medium text-slate-600 transition-all hover:bg-slate-200/60 hover:text-foreground sm:flex-initial sm:px-4 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white",
                  "data-active:font-semibold",
                  ACTIVE_TAB_TONE_STYLES[tone]
                )}
              >
                <span>{tab.label}</span>
                {typeof tab.count === "number" ? (
                  <span
                    className={cn(
                      "ml-1 inline-flex items-center justify-center rounded-md px-1.5 py-0.5 font-mono text-xs leading-none transition-colors",
                      isActive
                        ? ACTIVE_COUNT_TONE_STYLES[tone]
                        : "bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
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

      <div className="relative w-full sm:w-80">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className="h-11 w-full rounded-xl border border-border/80 bg-background/95 pr-9 pl-10 text-sm text-foreground placeholder:text-slate-500 shadow-2xs transition-colors hover:border-slate-400/70 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/25 focus:outline-none dark:bg-slate-950/85 dark:placeholder:text-slate-400 dark:hover:border-slate-600 dark:focus:border-orange-400 dark:focus:ring-orange-400/25"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute top-1/2 right-2.5 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-foreground dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Clear search"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
