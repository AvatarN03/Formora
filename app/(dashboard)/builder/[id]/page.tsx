import React from 'react'
import { notFound } from 'next/navigation'

import { getFormById } from '@/actions/form'

import FormBuilder from '@/components/builder/FormBuilder'

const FormBuilderPage = async ({
    params
}:{
    params: Promise<{ id: string }>
}) => {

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
