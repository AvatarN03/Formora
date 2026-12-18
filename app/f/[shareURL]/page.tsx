import { notFound } from "next/navigation";

import FormExpiredView from "@/components/forms/public/FormExpiredView";
import FormSubmitComponent from "@/components/forms/public/FormSubmitComponent";

import { isFormExpired } from "@/lib/form-expiry";
import {
  getPublishedFormByShareURL,
  getPublishedFormMetadata,
} from "@/lib/form-queries";
import { parseFormElements } from "@/lib/form-validation";
import { BRAND_NAME, NO_INDEX_ROBOTS, formatFormPageTitle } from "@/lib/metadata";

import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shareURL: string }>;
}): Promise<Metadata> {
  const { shareURL } = await params;
  const form = await getPublishedFormMetadata(shareURL);

  if (!form) {
    return {
      title: "Form Not Found",
    };
  }

  if (isFormExpired(form.expiresAt)) {
    return {
      title: formatFormPageTitle(form.name, "Expired"),
      robots: NO_INDEX_ROBOTS,
    };
  }

  const title = formatFormPageTitle(form.name);
  const description = form.description?.trim() || undefined;

  return {
    title,
    ...(description ? { description } : {}),
    openGraph: {
      title: `${title} | ${BRAND_NAME}`,
      ...(description ? { description } : {}),
      type: "website",
    },
  };
}

export default async function PublicFormPage({
  params,
}: {
  params: Promise<{ shareURL: string }>;
}) {
  const { shareURL } = await params;
  let form;
  try {
    form = await getPublishedFormByShareURL(shareURL);
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === "Invalid form link" ||
        error.message === "Published form not found")
    ) {
      notFound();
    }
    throw error;
  }

  if (form.isExpired) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground sm:px-6">
        <FormExpiredView name={form.name} expiresAt={form.expiresAt} />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground sm:px-6">
      <FormSubmitComponent
        formUrl={shareURL}
        name={form.name}
        description={form.description}
        responsePolicy={form.responsePolicy ?? "ONE_PER_BROWSER"}
        rateLimitPerHour={form.rateLimitPerHour}
        expiresAt={form.expiresAt}
        content={parseFormElements(form.publishedContent ?? form.content)}
      />
    </main>
  );
}
