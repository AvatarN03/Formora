import { notFound } from "next/navigation";

import { getPublishedFormByShareURL } from "@/lib/form-queries";
import { parseFormElements } from "@/lib/form-validation";
import FormSubmitComponent from "@/components/forms/public/FormSubmitComponent";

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
