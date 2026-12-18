import Link from "next/link";
import { notFound } from "next/navigation";

import { auth } from "@clerk/nextjs/server";
import { ArrowLeft } from "lucide-react";

import FormPreview from "@/components/builder/FormPreview";
import { buttonVariants } from "@/components/ui/button";

import { getFormById, getFormMetadataById } from "@/lib/form-queries";
import { parseFormElements } from "@/lib/form-validation";
import { formatFormPageTitle } from "@/lib/metadata";

import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const form = await getFormMetadataById(id);

  return {
    title: formatFormPageTitle(form?.name ?? "", "Preview"),
  };
}

export default async function FormPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { userId, redirectToSignIn } = await auth();
  if (!userId) {
    return redirectToSignIn();
  }

  const { id } = await params;
  let form;
  try {
    form = await getFormById(id);
  } catch (error) {
    if (error instanceof Error && error.message === "Form not found") {
      notFound();
    }
    throw error;
  }
  const elements = parseFormElements(form.content);

  return (
    <main className="min-h-[calc(100vh-65px)] bg-background px-4 py-8 text-foreground sm:px-6 lg:py-12">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex items-center justify-between gap-4 border-b border-border/60 pb-5">
          <Link
            href={`/builder/${id}`}
            className={buttonVariants({
              variant: "ghost",
              size: "sm",
              className: "gap-2",
            })}
          >
            <ArrowLeft className="size-4" />
            Back to builder
          </Link>
          <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Preview mode
          </span>
        </div>

        <FormPreview
          form={{ name: form.name, description: form.description }}
          elements={elements}
        />
      </div>
    </main>
  );
}
