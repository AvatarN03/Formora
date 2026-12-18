import { Suspense } from "react";

import { auth } from "@clerk/nextjs/server";

import { FormCollection, FormCollectionSkeleton } from "@/components/forms/form-collection";
import { StatsCards, StatsCardsSkeleton } from "@/components/forms/stats-cards";
import CreateForm from "@/components/forms/createForm";

import { getUserFormCounts } from "@/lib/form-queries";

async function CreateFormAction({ userId }: { userId: string }) {
  const { totalForms } = await getUserFormCounts(userId);
  return <CreateForm totalForms={totalForms} />;
}

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Console",
};

export default async function ConsolePage() {
  const { userId, redirectToSignIn } = await auth();

  if (!userId) {
    return redirectToSignIn();
  }

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-background">
      {/* Subtle Ambient Warm Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-32 -z-10 size-120 rounded-full bg-linear-to-br from-primary/6 via-orange-400/2 to-transparent blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -left-32 -z-10 size-105 rounded-full bg-linear-to-tr from-primary/4 via-orange-400/2 to-transparent blur-[120px]"
      />

      <div className="mx-auto max-w-384 space-y-12 px-5 pt-7 pb-10 sm:px-6 lg:px-10 lg:pt-10 lg:pb-14">
        {/* Workspace Hero: identity + primary action on the left, performance bento on the right */}
        <div className="grid gap-10 border-b border-border/40 pb-8 lg:grid-cols-[9fr_11fr] lg:gap-12 xl:grid-cols-[7fr_10fr]">
          {/* Left: title + primary action */}
          <div className="flex flex-col justify-start gap-6">
            <h1 className="text-4xl font-bold uppercase tracking-tight sm:text-6xl xl:text-7xl leading-[0.98] text-foreground">
              Your forms, <br />
              <span className="text-muted-foreground">in focus.</span>
            </h1>

            <div className="flex flex-wrap items-center justify-end sm:justify-start gap-3">
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground md:inline">
                {new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" })}
              </span>
              <Suspense fallback={<CreateForm />}>
                <CreateFormAction userId={userId} />
              </Suspense>
            </div>
          </div>

          {/* Right: performance overview bento */}
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xs font-mono uppercase tracking-[0.14em] text-muted-foreground font-semibold">
                Performance Overview
              </h2>
            </div>
            <Suspense fallback={<StatsCardsSkeleton />}>
              <StatsCards userId={userId} />
            </Suspense>
          </section>
        </div>

        {/* Section 2: Form Collection */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-xs font-mono uppercase tracking-[0.14em] text-muted-foreground font-semibold">
              Forms Library
            </h2>
            <p className="hidden md:block text-xs text-muted-foreground">
              Open the builder, review responses, or share a published link.
            </p>
          </div>
          <Suspense fallback={<FormCollectionSkeleton />}>
            <FormCollection userId={userId} />
          </Suspense>
        </section>
      </div>
    </main>
  );
}
