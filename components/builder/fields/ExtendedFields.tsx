"use client";

import { AlignLeft, Link2, Mail, Phone, Star } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { FormElement } from "../FormElements";
import {
  NumberProperty,
  PropertiesGroup,
  RequiredProperty,
  TextProperty,
} from "./ElementProperties";

export const TextAreaFormElement: FormElement = {
  type: "TextArea",
  constuct: (id) => ({
    id,
    type: "TextArea",
    extraAttributes: {
      label: "Long Answer",
      placeholder: "Write your detailed response...",
      helperText: "",
      required: false,
      rows: "4",
      minLength: "",
      maxLength: "",
    },
  }),
  designerBtn: { icon: AlignLeft, label: "Long Text" },
  designerComponent: ({ element }) => (
    <div className="w-full rounded-lg border border-border/70 bg-card/90 p-4 shadow-2xs">
      <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
        <AlignLeft className="size-4 text-primary" />
        <span>{String(element.extraAttributes?.label ?? "Long Answer")}</span>
        {element.extraAttributes?.required ? <span className="text-primary">*</span> : null}
      </div>
      <Textarea
        readOnly
        tabIndex={-1}
        rows={Math.min(12, Math.max(2, Number(element.extraAttributes?.rows) || 4))}
        placeholder={String(
          element.extraAttributes?.placeholder ?? "Write your detailed response...",
        )}
        className="resize-none rounded-lg border-border/70 bg-background/50 text-foreground"
      />
      {element.extraAttributes?.helperText ? (
        <p className="mt-2 hidden text-xs text-muted-foreground sm:block">
          {String(element.extraAttributes.helperText)}
        </p>
      ) : null}
    </div>
  ),
  propertiesComponent: ({ element, updateElement }) => (
    <PropertiesGroup>
      <TextProperty element={element} updateElement={updateElement!} name="label" label="Label" />
      <TextProperty element={element} updateElement={updateElement!} name="placeholder" label="Placeholder" />
      <TextProperty element={element} updateElement={updateElement!} name="helperText" label="Helper text" />
      <NumberProperty element={element} updateElement={updateElement!} name="rows" label="Rows" min={2} max={12} />
      <NumberProperty element={element} updateElement={updateElement!} name="minLength" label="Min length" min={0} max={10000} />
      <NumberProperty element={element} updateElement={updateElement!} name="maxLength" label="Max length" min={1} max={10000} />
      <RequiredProperty element={element} updateElement={updateElement!} />
    </PropertiesGroup>
  ),
  formComponent: () => <textarea />,
};

export const EmailFieldFormElement: FormElement = {
  type: "EmailField",
  constuct: (id) => ({
    id,
    type: "EmailField",
    extraAttributes: {
      label: "Email Address",
      placeholder: "name@example.com",
      helperText: "",
      required: false,
    },
  }),
  designerBtn: { icon: Mail, label: "Email" },
  designerComponent: ({ element }) => (
    <div className="w-full rounded-lg border border-border/70 bg-card/90 p-4 shadow-2xs">
      <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
        <Mail className="size-4 text-primary" />
        <span>{String(element.extraAttributes?.label ?? "Email Address")}</span>
        {element.extraAttributes?.required ? <span className="text-primary">*</span> : null}
      </div>
      <Input
        readOnly
        type="email"
        placeholder={String(element.extraAttributes?.placeholder ?? "name@example.com")}
        className="rounded-lg border-border/70 bg-background/50 text-foreground"
      />
      {element.extraAttributes?.helperText ? (
        <p className="mt-2 hidden text-xs text-muted-foreground sm:block">
          {String(element.extraAttributes.helperText)}
        </p>
      ) : null}
    </div>
  ),
  propertiesComponent: ({ element, updateElement }) => (
    <PropertiesGroup>
      <TextProperty element={element} updateElement={updateElement!} name="label" label="Label" />
      <TextProperty element={element} updateElement={updateElement!} name="placeholder" label="Placeholder" />
      <TextProperty element={element} updateElement={updateElement!} name="helperText" label="Helper text" />
      <RequiredProperty element={element} updateElement={updateElement!} />
    </PropertiesGroup>
  ),
  formComponent: () => <input type="email" />,
};

export const PhoneFieldFormElement: FormElement = {
  type: "PhoneField",
  constuct: (id) => ({
    id,
    type: "PhoneField",
    extraAttributes: {
      label: "Phone Number",
      placeholder: "+1 (555) 000-0000",
      helperText: "",
      required: false,
    },
  }),
  designerBtn: { icon: Phone, label: "Phone" },
  designerComponent: ({ element }) => (
    <div className="w-full rounded-lg border border-border/70 bg-card/90 p-4 shadow-2xs">
      <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
        <Phone className="size-4 text-primary" />
        <span>{String(element.extraAttributes?.label ?? "Phone Number")}</span>
        {element.extraAttributes?.required ? <span className="text-primary">*</span> : null}
      </div>
      <Input
        readOnly
        type="tel"
        placeholder={String(element.extraAttributes?.placeholder ?? "+1 (555) 000-0000")}
        className="rounded-lg border-border/70 bg-background/50 text-foreground"
      />
      {element.extraAttributes?.helperText ? (
        <p className="mt-2 hidden text-xs text-muted-foreground sm:block">
          {String(element.extraAttributes.helperText)}
        </p>
      ) : null}
    </div>
  ),
  propertiesComponent: ({ element, updateElement }) => (
    <PropertiesGroup>
      <TextProperty element={element} updateElement={updateElement!} name="label" label="Label" />
      <TextProperty element={element} updateElement={updateElement!} name="placeholder" label="Placeholder" />
      <TextProperty element={element} updateElement={updateElement!} name="helperText" label="Helper text" />
      <RequiredProperty element={element} updateElement={updateElement!} />
    </PropertiesGroup>
  ),
  formComponent: () => <input type="tel" />,
};

export const URLFieldFormElement: FormElement = {
  type: "URLField",
  constuct: (id) => ({
    id,
    type: "URLField",
    extraAttributes: {
      label: "Website URL",
      placeholder: "https://example.com",
      helperText: "",
      required: false,
    },
  }),
  designerBtn: { icon: Link2, label: "Website URL" },
  designerComponent: ({ element }) => (
    <div className="w-full rounded-lg border border-border/70 bg-card/90 p-4 shadow-2xs">
      <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
        <Link2 className="size-4 text-primary" />
        <span>{String(element.extraAttributes?.label ?? "Website URL")}</span>
        {element.extraAttributes?.required ? <span className="text-primary">*</span> : null}
      </div>
      <Input
        readOnly
        type="url"
        placeholder={String(element.extraAttributes?.placeholder ?? "https://example.com")}
        className="rounded-lg border-border/70 bg-background/50 text-foreground"
      />
      {element.extraAttributes?.helperText ? (
        <p className="mt-2 hidden text-xs text-muted-foreground sm:block">
          {String(element.extraAttributes.helperText)}
        </p>
      ) : null}
    </div>
  ),
  propertiesComponent: ({ element, updateElement }) => (
    <PropertiesGroup>
      <TextProperty element={element} updateElement={updateElement!} name="label" label="Label" />
      <TextProperty element={element} updateElement={updateElement!} name="placeholder" label="Placeholder" />
      <TextProperty element={element} updateElement={updateElement!} name="helperText" label="Helper text" />
      <RequiredProperty element={element} updateElement={updateElement!} />
    </PropertiesGroup>
  ),
  formComponent: () => <input type="url" />,
};

export const RatingFieldFormElement: FormElement = {
  type: "RatingField",
  constuct: (id) => ({
    id,
    type: "RatingField",
    extraAttributes: {
      label: "Rating",
      helperText: "Select a rating",
      required: false,
      maxRating: "5",
    },
  }),
  designerBtn: { icon: Star, label: "Rating" },
  designerComponent: ({ element }) => {
    const maxRating = Math.min(10, Math.max(3, Number(element.extraAttributes?.maxRating ?? 5) || 5));
    return (
      <div className="w-full rounded-lg border border-border/70 bg-card/90 p-4 shadow-2xs">
        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
          <Star className="size-4 text-primary" />
          <span>{String(element.extraAttributes?.label ?? "Rating")}</span>
          {element.extraAttributes?.required ? <span className="text-primary">*</span> : null}
        </div>
        <div className="flex items-center gap-1.5">
          {Array.from({ length: maxRating }, (_, idx) => (
            <div
              key={idx}
              className="flex size-8 items-center justify-center rounded-lg border border-border/70 bg-background/60 text-muted-foreground"
            >
              <Star className="size-4" />
            </div>
          ))}
        </div>
        {element.extraAttributes?.helperText ? (
          <p className="mt-2 hidden text-xs text-muted-foreground sm:block">
            {String(element.extraAttributes.helperText)}
          </p>
        ) : null}
      </div>
    );
  },
  propertiesComponent: ({ element, updateElement }) => (
    <PropertiesGroup>
      <TextProperty element={element} updateElement={updateElement!} name="label" label="Label" />
      <TextProperty element={element} updateElement={updateElement!} name="helperText" label="Helper text" />
      <NumberProperty element={element} updateElement={updateElement!} name="maxRating" label="Scale (3–10)" min={3} max={10} />
      <RequiredProperty element={element} updateElement={updateElement!} />
    </PropertiesGroup>
  ),
  formComponent: () => <div>Rating</div>,
};
