
import { Skeleton } from "@/components/ui/skeleton";
import { FormsView } from "./forms-view";

import { getForms } from "@/lib/form-queries";

interface FormCollectionProps {
  userId: string;
}

export async function FormCollection({ userId }: FormCollectionProps) {
  const forms = await getForms(userId);

  return <FormsView forms={forms} />;
}

export function FormCollectionSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card/60 shadow-xs">
      <div className="flex flex-col gap-3 border-b border-border/60 bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <Skeleton className="h-9 w-64 rounded-lg" />
        <Skeleton className="h-9 w-full rounded-lg sm:w-72" />
      </div>
      <div className="hidden items-center gap-4 border-b border-border/50 bg-muted/25 px-5 py-2.5 md:grid md:grid-cols-[minmax(0,1fr)_4.5rem_5.5rem_auto] lg:grid-cols-[minmax(0,1fr)_4.5rem_5.5rem_6.5rem_5rem_auto]">
        <Skeleton className="h-2.5 w-10 rounded-sm" />
        <Skeleton className="ml-auto h-2.5 w-10 rounded-sm" />
        <Skeleton className="ml-auto h-2.5 w-16 rounded-sm" />
        <Skeleton className="ml-auto hidden h-2.5 w-16 rounded-sm lg:block" />
        <Skeleton className="ml-auto hidden h-2.5 w-10 rounded-sm lg:block" />
        <Skeleton className="ml-auto h-2.5 w-14 rounded-sm" />
      </div>
      <div className="divide-y divide-border/50">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="flex flex-col gap-3 px-4 py-4 sm:px-5 md:grid md:grid-cols-[minmax(0,1fr)_4.5rem_5.5rem_auto] md:items-center md:gap-4 md:py-3.5 lg:grid-cols-[minmax(0,1fr)_4.5rem_5.5rem_6.5rem_5rem_auto]"
          >
            <div className="flex min-w-0 items-start gap-3">
              <Skeleton className="size-8 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3.5 w-44 rounded-md" />
                <Skeleton className="h-3 w-64 max-w-full rounded-md" />
              </div>
            </div>
            <div className="flex items-center gap-4 pl-11 md:contents md:pl-0">
              <Skeleton className="h-4 w-10 rounded-md" />
              <Skeleton className="h-4 w-12 rounded-md" />
              <Skeleton className="hidden h-4 w-12 rounded-md lg:block" />
              <Skeleton className="hidden h-4 w-10 rounded-md lg:block" />
            </div>
            <div className="flex items-center justify-end gap-1.5 pl-11 md:pl-0">
              <Skeleton className="h-8 w-24 rounded-lg" />
              <Skeleton className="size-8 rounded-lg" />
              <Skeleton className="size-8 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-border/50 bg-muted/20 px-4 py-2.5 sm:px-5">
        <Skeleton className="h-2.5 w-32 rounded-sm" />
        <Skeleton className="h-2.5 w-28 rounded-sm" />
      </div>
    </div>
  );
}
