import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { getFormById } from "@/actions/form";
import { buttonVariants } from "@/components/ui/button";
import type { FormElementInstance } from "@/components/builder/FormElements";
import FormPreview from "@/components/builder/FormPreview";

function parseContent(content: string): FormElementInstance[] {
  try {
    const parsed: unknown = JSON.parse(content);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((element): element is FormElementInstance => {
      if (!element || typeof element !== "object") return false;
      const candidate = element as { id?: unknown; type?: unknown };
      return typeof candidate.id === "string" && typeof candidate.type === "string";
    });
  } catch {
    return [];
  }
}

export default async function FormPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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
  const elements = parseContent(form.content);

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
