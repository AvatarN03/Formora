import { notFound } from "next/navigation";

import { getPublishedFormByShareURL } from "@/actions/form";
import { parseFormElements } from "@/lib/form-validation";
import FormSubmitComponent from "@/components/forms/public/FormSubmitComponent";

export default async function PublicFormPage({
  params,
}: {
  params: Promise<{ shareURL: string }>;
}) {
  const { shareURL } = await params;
  const form = await getPublishedFormByShareURL(shareURL).catch(() => null);

  if (!form) notFound();

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground sm:px-6">
      <FormSubmitComponent
        formUrl={shareURL}
        name={form.name}
        description={form.description}
        responsePolicy={form.responsePolicy ?? "ONE_PER_BROWSER"}
        content={parseFormElements(form.publishedContent ?? form.content)}
      />
    </main>
  );
}
