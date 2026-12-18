import { notFound } from "next/navigation";

import { auth } from "@clerk/nextjs/server";

import FormBuilder from "@/components/builder/FormBuilder";

import { getFormById, getFormMetadataById } from "@/lib/form-queries";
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
  try {
    form = await getFormById(id);
  } catch (error) {
    if (error instanceof Error && error.message === "Form not found") {
      notFound();
    }
    throw error;
  }

  return (
    <FormBuilder form={form} />
  )
}

export default FormBuilderPage
