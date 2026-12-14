"use client";

import { useState, type ReactNode } from "react";
import { BarChart3, Inbox, ListChecks, Table2 } from "lucide-react";
import { cn } from "@/lib/utils";

import type { ResponseInsight } from "@/lib/response-analytics";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import QuestionInsightsGrid from "@/components/forms/responses/QuestionInsightsGrid";
import ResponseViewer, {
  type ResponseViewerColumn,
  type ResponseViewerRecord,
} from "@/components/forms/responses/ResponseViewer";

export type ResponsesTab = "overview" | "questions" | "responses";

export default function ResponsesWorkspace({
  initialTab = "overview",
  overviewContent,
  insights,
  totalSubmissions,
  isPublished,
  columns,
  submissions,
  locationOptions,
}: {
  initialTab?: ResponsesTab;
  overviewContent: ReactNode;
  insights: ResponseInsight[];
  totalSubmissions: number;
  isPublished: boolean;
  columns: ResponseViewerColumn[];
  submissions: ResponseViewerRecord[];
  locationOptions: string[];
}) {
  const [activeTab, setActiveTab] = useState<ResponsesTab>(initialTab);

  const handleTabChange = (value: string) => {
    const nextTab = value as ResponsesTab;
    setActiveTab(nextTab);

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (nextTab === "overview") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", nextTab);
      }
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  };

  return (
    <Tabs
      value={activeTab}
      onValueChange={handleTabChange}
      className="mt-6 w-full flex-col gap-6"
    >
      <div className="w-full border-b border-border/60 pb-4">
        <TabsList className="flex h-10 w-full items-center gap-1 rounded-xl border border-border/60 bg-muted/40 p-1 shadow-2xs sm:inline-flex sm:w-auto">
          <TabsTrigger
            value="overview"
            className={cn(
              "h-8 flex-1 gap-1.5 rounded-lg border border-transparent px-2.5 text-xs font-medium text-muted-foreground transition-colors sm:flex-initial sm:px-3.5",
              "not-data-active:hover:bg-muted/70 not-data-active:hover:text-foreground",
              "data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground",
            )}
          >
            <BarChart3 className="size-3.5 shrink-0" />
            <span>Overview</span>
          </TabsTrigger>

          <TabsTrigger
            value="questions"
            className={cn(
              "h-8 flex-1 gap-1.5 rounded-lg border border-transparent px-2.5 text-xs font-medium text-muted-foreground transition-colors sm:flex-initial sm:px-3.5",
              "not-data-active:hover:bg-muted/70 not-data-active:hover:text-foreground",
              "data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground",
            )}
          >
            <ListChecks className="size-3.5 shrink-0" />
            <span>Questions</span>
          </TabsTrigger>

          <TabsTrigger
            value="responses"
            className={cn(
              "h-8 flex-1 gap-1.5 rounded-lg border border-transparent px-2.5 text-xs font-medium text-muted-foreground transition-colors sm:flex-initial sm:px-3.5",
              "not-data-active:hover:bg-muted/70 not-data-active:hover:text-foreground",
              "data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground",
            )}
          >
            <Table2 className="size-3.5 shrink-0" />
            <span>Responses</span>
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="overview" className="w-full space-y-6">
        {overviewContent}
      </TabsContent>

      <TabsContent value="questions" className="w-full">
        <QuestionInsightsGrid
          insights={insights}
          totalSubmissions={totalSubmissions}
          isPublished={isPublished}
        />
      </TabsContent>

      <TabsContent value="responses" className="w-full">
        {totalSubmissions === 0 ? (
          <div className="rounded-2xl border border-border/60 bg-card/60 px-6 py-20 text-center shadow-xs">
            <Inbox className="mx-auto size-8 text-muted-foreground" />
            <h2 className="mt-4 text-base font-semibold">No responses yet</h2>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
              {isPublished
                ? "Individual submissions will appear here after someone completes the published form."
                : "This form is still a draft. Publish it from the builder to start collecting responses."}
            </p>
          </div>
        ) : (
          <ResponseViewer
            columns={columns}
            submissions={submissions}
            locationOptions={locationOptions}
          />
        )}
      </TabsContent>
    </Tabs>
  );
}
