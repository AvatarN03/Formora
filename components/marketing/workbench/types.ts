export type FieldType = "text" | "email" | "choice" | "rating";

export type ViewMode = "canvas" | "response" | "field";

export type WindowState = "normal" | "minimized" | "maximized";

export type AnswerValue = string | number;

export interface FormFieldItem {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
  validation?: string;
}

export const INITIAL_FIELDS: FormFieldItem[] = [
  {
    id: "f_1",
    type: "text",
    label: "What is your primary workspace name?",
    placeholder: "e.g. Acme Design Labs",
    required: true,
  },
  {
    id: "f_2",
    type: "choice",
    label: "How does your team capture customer inputs today?",
    options: ["Google Forms / Typeform", "Custom coded forms", "Not collecting yet"],
    required: true,
  },
  {
    id: "f_3",
    type: "email",
    label: "Where should we send your submission receipt?",
    placeholder: "alex@domain.com",
    required: false,
    validation: "Email format validated",
  },
  {
    id: "f_4",
    type: "rating",
    label: "Rate the speed of your current workflow",
    required: true,
  },
];

export const INITIAL_ANSWERS: Record<string, AnswerValue> = {
  f_1: "",
  f_2: "Custom coded forms",
  f_3: "",
  f_4: 4,
};

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  text: "Short text",
  email: "Email address",
  choice: "Single choice",
  rating: "Rating scale",
};

export const PALETTE_ITEMS: ReadonlyArray<{
  type: FieldType;
  label: string;
  desc: string;
}> = [
  { type: "text", label: "Short text", desc: "Single line input" },
  { type: "email", label: "Email address", desc: "Format validated" },
  { type: "choice", label: "Single choice", desc: "Radio selection" },
  { type: "rating", label: "Rating scale", desc: "1 to 5 scale" },
];

export const FIELD_DEFAULTS: Record<
  FieldType,
  Omit<FormFieldItem, "id" | "type">
> = {
  text: {
    label: "Untitled question",
    placeholder: "Write your response...",
    required: true,
  },
  email: {
    label: "Contact email",
    placeholder: "name@company.com",
    required: true,
  },
  choice: {
    label: "Select one option",
    placeholder: "Write your response...",
    required: true,
    options: ["Option A", "Option B"],
  },
  rating: {
    label: "Overall satisfaction",
    placeholder: "Write your response...",
    required: true,
  },
};
