
import z from "zod";

export const FORM_NAME_MAX_LENGTH = 80;
export const FORM_DESCRIPTION_MAX_LENGTH = 60;

export const formDescriptionSchema = z
  .string()
  .trim()
  .max(FORM_DESCRIPTION_MAX_LENGTH, {
    message: `Description must be ${FORM_DESCRIPTION_MAX_LENGTH} characters or less.`,
  });

export const formSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Name must be at least 2 characters." })
    .max(FORM_NAME_MAX_LENGTH, {
      message: `Name must be ${FORM_NAME_MAX_LENGTH} characters or less.`,
    }),
  description: formDescriptionSchema.optional(),
});

export type FormValues = z.infer<typeof formSchema>;