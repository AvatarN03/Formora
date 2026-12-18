"use client";

import { useState } from "react";

import { Pencil } from "lucide-react";

import { cn } from "@/lib/utils";

interface InlineEditableTextProps {
  value: string;
  onSave: (nextValue: string) => Promise<boolean>;
  allowEmpty?: boolean;
  maxLength?: number;
  showCharCount?: boolean;
  placeholder?: string;
  emptyLabel?: string;
  title?: string;
  ariaLabel: string;
  as?: "h1" | "p";
  displayClassName?: string;
  emptyClassName?: string;
  inputClassName?: string;
}

/**
 * Double-click inline text editor that isolates draft/editing state from parent containers.
 */
export function InlineEditableText({
  value,
  onSave,
  allowEmpty = false,
  maxLength,
  showCharCount = false,
  placeholder,
  emptyLabel,
  title,
  ariaLabel,
  as = "p",
  displayClassName,
  emptyClassName,
  inputClassName,
}: InlineEditableTextProps) {
  const [draft, setDraft] = useState(value);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const commit = async () => {
    if (isSaving) return;
    const trimmed = draft.trim();
    if ((!allowEmpty && !trimmed) || trimmed === value) {
      setDraft(value);
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    try {
      const saved = await onSave(trimmed);
      if (saved) {
        setIsEditing(false);
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (isEditing) {
    return (
      <div className="flex items-center gap-3">
        <input
          autoFocus
          maxLength={maxLength}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => void commit()}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void commit();
            }
            if (event.key === "Escape") {
              setDraft(value);
              setIsEditing(false);
            }
          }}
          disabled={isSaving}
          placeholder={placeholder}
          className={inputClassName}
          aria-label={ariaLabel}
        />
        {showCharCount && typeof maxLength === "number" ? (
          <span
            className={cn(
              "shrink-0 font-mono text-[10px] tabular-nums",
              draft.length >= maxLength - 10
                ? "text-amber-600 dark:text-amber-400"
                : "text-muted-foreground",
            )}
          >
            {draft.length}/{maxLength}
          </span>
        ) : null}
      </div>
    );
  }

  const Tag = as;
  const isEmpty = !value;
  const startEditing = () => {
    setDraft(value);
    setIsEditing(true);
  };

  return (
    <div className="group inline-flex max-w-full items-center gap-2">
      <Tag
        tabIndex={0}
        onDoubleClick={startEditing}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === "F2") {
            event.preventDefault();
            startEditing();
          }
        }}
        title={title}
        aria-label={`${ariaLabel}: ${value || emptyLabel || "Empty"}. Press Enter or double-click to edit.`}
        className={cn(
          displayClassName,
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
          isEmpty && emptyClassName,
        )}
      >
        {value || emptyLabel}
      </Tag>
      <button
        type="button"
        onClick={startEditing}
        aria-label={`Edit ${ariaLabel.toLowerCase()}`}
        title={title}
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground/70 transition-all hover:bg-muted hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
      >
        <Pencil className="size-3.5" />
      </button>
    </div>
  );
}
