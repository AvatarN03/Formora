import {
  BarChart2,
  Eye,
  FileText,
  TrendingDown,
} from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";

import { getFormStats } from "@/lib/form-queries";
import { cn } from "@/lib/utils";

interface StatsCardsProps {
  userId: string;
}

export async function StatsCards({ userId }: StatsCardsProps) {
  const {
    totalForms,
    totalVisits,
    totalSubmissions,
    submissionRate,
    bounceRate,
  } = await getFormStats(userId);

  const statItems = [
    {
      label: "Total forms",
      value: totalForms.toLocaleString(),
      sub:
        totalForms === 1
          ? "1 active form"
          : `${totalForms.toLocaleString()} active forms`,
      icon: FileText,
    },
    {
      label: "Total visits",
      value: totalVisits.toLocaleString(),
      sub: "All-time form impressions",
      icon: Eye,
    },
    {
      label: "Submission rate",
      value: `${submissionRate.toFixed(1)}%`,
      sub: `${totalSubmissions.toLocaleString()} completed responses`,
      icon: BarChart2,
    },
    {
      label: "Bounce rate",
      value: `${bounceRate.toFixed(1)}%`,
      sub: "Visits without submissions",
      icon: TrendingDown,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {statItems.map((stat, idx) => {
        const Icon = stat.icon;
        const isFeature = idx === 0;

        return (
          <div
            key={stat.label}
            className={cn(
              "group relative flex flex-col overflow-hidden rounded-2xl bg-card p-5 shadow-xs",
              isFeature && "lg:row-span-2 lg:justify-between",
              idx === 3 && "lg:col-span-2",
            )}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-px translate-x-[-104%] bg-primary transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 motion-reduce:transition-none"
            />
            <div className="relative z-10">
              <div className="mb-3 flex items-center justify-between text-muted-foreground">
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider transition-colors duration-300 group-hover:text-primary-foreground/85">
                  {stat.label}
                </span>
                <div className="flex size-7 items-center justify-center rounded-lg bg-secondary/70 text-primary transition-colors duration-300 group-hover:bg-primary-foreground/15 group-hover:text-primary-foreground">
                  <Icon className="size-3.5" />
                </div>
              </div>
              <div
                className={cn(
                  "text-2xl font-bold tracking-tight tabular-nums text-foreground transition-colors duration-300 group-hover:text-primary-foreground sm:text-3xl",
                  isFeature && "lg:text-4xl",
                )}
              >
                {stat.value}
              </div>
            </div>
            <p className="relative z-10 mt-1 text-xs text-muted-foreground transition-colors duration-300 group-hover:text-primary-foreground/80">
              {stat.sub}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export function StatsCardsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 4 }).map((_, idx) => (
        <div
          key={idx}
          className={cn(
            "flex flex-col space-y-3 rounded-2xl bg-card p-5 shadow-xs",
            idx === 0 && "lg:row-span-2 lg:justify-between",
            idx === 3 && "lg:col-span-2",
          )}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-20 rounded-md" />
              <Skeleton className="size-7 rounded-lg" />
            </div>
            <Skeleton className="h-8 w-24 rounded-md" />
          </div>
          <Skeleton className="h-3 w-32 rounded-md" />
        </div>
      ))}
    </div>
  );
}
