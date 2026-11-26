"use client";

import { useRef, useState } from "react";
import {
  Eye,
  Maximize2,
  Minimize2,
  Minus,
  RotateCcw,
  SlidersHorizontal,
  Settings2,
} from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { WorkbenchCanvas } from "./workbench/workbench-canvas";
import { WorkbenchPreview } from "./workbench/workbench-preview";
import { WorkbenchField } from "./workbench/workbench-field";

import {
  AnswerValue,
  FIELD_DEFAULTS,
  FieldType,
  FormFieldItem,
  INITIAL_ANSWERS,
  INITIAL_FIELDS,
  ViewMode,
  WindowState,
} from "./workbench/types";


const VIEW_MODES: ReadonlyArray<{
  id: ViewMode;
  label: string;
  Icon: typeof SlidersHorizontal;
}> = [
    { id: "canvas", label: "Canvas", Icon: SlidersHorizontal },
    { id: "response", label: "Response", Icon: Eye },
    { id: "field", label: "Field", Icon: Settings2 },
  ];

export function WorkbenchSection() {
  const [fields, setFields] = useState<FormFieldItem[]>(INITIAL_FIELDS);
  const [activeFieldId, setActiveFieldId] = useState<string>("f_1");
  const [viewMode, setViewMode] = useState<ViewMode>("canvas");
  const [windowState, setWindowState] = useState<WindowState>("normal");
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>(INITIAL_ANSWERS);
  const [submitted, setSubmitted] = useState(false);
  const nextIdRef = useRef(INITIAL_FIELDS.length + 1);

  const moveField = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= fields.length) return;
    const updated = [...fields];
    [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
    setFields(updated);
  };

  const removeField = (id: string) => {
    if (fields.length <= 1) return;
    const filtered = fields.filter((f) => f.id !== id);
    setFields(filtered);
    if (activeFieldId === id) {
      setActiveFieldId(filtered[0].id);
    }
  };

  const addField = (type: FieldType) => {
    const newId = `f_${nextIdRef.current++}`;
    const newField: FormFieldItem = {
      id: newId,
      type,
      ...FIELD_DEFAULTS[type],
    };
    setFields([...fields, newField]);
    setActiveFieldId(newId);
  };

  const resetWorkbench = () => {
    setFields(INITIAL_FIELDS);
    setActiveFieldId("f_1");
    setAnswers(INITIAL_ANSWERS);
    setSubmitted(false);
    setWindowState("normal");
  };

  const activeField = fields.find((f) => f.id === activeFieldId) || fields[0];

  const updateActiveFieldLabel = (val: string) => {
    setFields(
      fields.map((f) => (f.id === activeFieldId ? { ...f, label: val } : f))
    );
  };

  const updateActiveFieldPlaceholder = (val: string) => {
    setFields(
      fields.map((f) =>
        f.id === activeFieldId ? { ...f, placeholder: val } : f
      )
    );
  };

  const toggleActiveFieldRequired = () => {
    setFields(
      fields.map((f) =>
        f.id === activeFieldId ? { ...f, required: !f.required } : f
      )
    );
  };

  const isMaximized = windowState === "maximized";
  const isMinimized = windowState === "minimized";

  return (
    <TooltipProvider delay={150}>
      <section
        id="workbench"
        className="landing-reveal relative mx-auto max-w-7xl px-5 py-12 sm:px-6 lg:px-10"
      >
        {/* Title moved outside & above the workbench wrapper */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="size-2 rounded-full bg-primary" />
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-foreground">
              Interactive Workbench
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Compose fields, test responses, and inspect field properties live.
          </p>
        </div>

        {/* Backdrop when maximized */}
        {isMaximized && (
          <div
            aria-hidden="true"
            onClick={() => setWindowState("normal")}
            className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm"
          />
        )}

        {/* MacBook-style Window Wrapper */}
        <div
          className={
            isMaximized
              ? "fixed inset-4 sm:inset-6 z-50 flex flex-col rounded-2xl border border-border bg-card shadow-2xl ring-1 ring-border/30 overflow-hidden"
              : "rounded-2xl border border-border/80 bg-card/95 shadow-sm ring-1 ring-border/20 backdrop-blur-sm overflow-hidden transition-all"
          }
        >
          {/* MacBook-style Window Header */}
          <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-muted/30 px-4 py-2.5 sm:px-5">
            {/* Left: Three colored window control buttons + form name */}
            <div className="flex min-w-0 items-center gap-3">
              <div className="group/controls flex shrink-0 items-center gap-2">
                <Tooltip>
                  <TooltipTrigger
                    type="button"
                    aria-label="Reset workbench"
                    onClick={resetWorkbench}
                    className="flex size-3 items-center justify-center rounded-full bg-rose-500 text-rose-950 transition-transform hover:scale-110"
                  >
                    <RotateCcw className="size-2 opacity-0 transition-opacity group-hover/controls:opacity-100" />
                  </TooltipTrigger>
                  <TooltipContent>Reset workbench</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger
                    type="button"
                    aria-label={isMinimized ? "Restore window" : "Minimize window"}
                    onClick={() =>
                      setWindowState((prev) =>
                        prev === "minimized" ? "normal" : "minimized"
                      )
                    }
                    className="flex size-3 items-center justify-center rounded-full bg-amber-400 text-amber-950 transition-transform hover:scale-110"
                  >
                    <Minus className="size-2 opacity-0 transition-opacity group-hover/controls:opacity-100" />
                  </TooltipTrigger>
                  <TooltipContent>
                    {isMinimized ? "Restore" : "Minimize"}
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger
                    type="button"
                    aria-label={isMaximized ? "Exit maximized view" : "Maximize window"}
                    onClick={() =>
                      setWindowState((prev) =>
                        prev === "maximized" ? "normal" : "maximized"
                      )
                    }
                    className="flex size-3 items-center justify-center rounded-full bg-emerald-500 text-emerald-950 transition-transform hover:scale-110"
                  >
                    {isMaximized ? (
                      <Minimize2 className="size-2 opacity-0 transition-opacity group-hover/controls:opacity-100" />
                    ) : (
                      <Maximize2 className="size-2 opacity-0 transition-opacity group-hover/controls:opacity-100" />
                    )}
                  </TooltipTrigger>
                  <TooltipContent>
                    {isMaximized ? "Restore size" : "Maximize"}
                  </TooltipContent>
                </Tooltip>
              </div>

              <span className="truncate font-mono text-[11px] text-muted-foreground">
                <span className="hidden sm:inline">customer_feedback.form</span>
                <span className="sm:hidden">feedback.form</span>
              </span>
            </div>

            {/* Right: Icon-only Tab Navigation with tooltips */}
            <div
              role="tablist"
              aria-label="Workbench tabs"
              className="flex shrink-0 items-center rounded-lg border border-border/50 bg-background/80 p-0.5"
            >
              {VIEW_MODES.map(({ id, label, Icon }) => {
                const isActive = viewMode === id;
                return (
                  <Tooltip key={id}>
                    <TooltipTrigger
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={label}
                      onClick={() => {
                        setViewMode(id);
                        if (isMinimized) setWindowState("normal");
                      }}
                      className={`flex size-7 items-center justify-center rounded-md transition-colors cursor-pointer ${isActive
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:text-foreground"
                        }`}
                    >
                      <Icon className="size-3.5" />
                    </TooltipTrigger>
                    <TooltipContent>{label}</TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          </div>

          {/* Window Body */}
          {!isMinimized && (
            <div className={isMaximized ? "flex-1 overflow-y-auto" : undefined}>
              {viewMode === "canvas" && (
                <WorkbenchCanvas
                  fields={fields}
                  activeFieldId={activeFieldId}
                  onSelectField={setActiveFieldId}
                  onAddField={addField}
                  onMoveField={moveField}
                  onRemoveField={removeField}
                />
              )}

              {viewMode === "response" && (
                <WorkbenchPreview
                  fields={fields}
                  answers={answers}
                  submitted={submitted}
                  onChangeAnswer={(fieldId, value) =>
                    setAnswers((prev) => ({ ...prev, [fieldId]: value }))
                  }
                  onSubmit={() => setSubmitted(true)}
                  onReset={() => setSubmitted(false)}
                />
              )}

              {viewMode === "field" && (
                <WorkbenchField
                  fields={fields}
                  activeFieldId={activeFieldId}
                  activeField={activeField}
                  onSelectField={setActiveFieldId}
                  onUpdateLabel={updateActiveFieldLabel}
                  onUpdatePlaceholder={updateActiveFieldPlaceholder}
                  onToggleRequired={toggleActiveFieldRequired}
                />
              )}
            </div>
          )}
        </div>
      </section>
    </TooltipProvider>
  );
}
