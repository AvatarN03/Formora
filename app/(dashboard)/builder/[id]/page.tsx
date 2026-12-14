import { notFound } from 'next/navigation'
import { auth } from '@clerk/nextjs/server'

import { getFormById } from '@/lib/form-queries'

import FormBuilder from '@/components/builder/FormBuilder'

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
