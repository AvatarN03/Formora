import { notFound } from "next/navigation";

import { auth } from "@clerk/nextjs/server";

import FormBuilder from "@/components/builder/FormBuilder";

import { getFormById, getFormMetadataById, getUserFormCounts } from "@/lib/form-queries";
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
    title: formatFormPageTitle(form?.name ?? "", "Builder"),
  };
}

const FormBuilderPage = async ({
  params
}: {
  params: Promise<{ id: string }>
}) => {
  const { userId, redirectToSignIn } = await auth();
  
  if (!userId) {
    return redirectToSignIn();
  }

  const { id } = await params;
  let form;
  let publishedFormsCount = 0;
  try {
    const [loadedForm, counts] = await Promise.all([
      getFormById(id),
      getUserFormCounts(userId),
    ]);
    form = loadedForm;
    publishedFormsCount = counts.publishedForms;
  } catch (error) {
    if (error instanceof Error && error.message === "Form not found") {
      notFound();
    }
    throw error;
  }

  return (
    <FormBuilder form={form} publishedFormsCount={publishedFormsCount} />
  )
}

export default FormBuilderPage
