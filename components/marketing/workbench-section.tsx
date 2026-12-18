"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Eye,
  Maximize2,
  Minimize2,
  Minus,
  RotateCcw,
  SlidersHorizontal,
  Settings2,
} from "lucide-react";

import { WorkbenchCanvas } from "./workbench/workbench-canvas";
import { WorkbenchPreview } from "./workbench/workbench-preview";
import { WorkbenchField } from "./workbench/workbench-field";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { cn } from "@/lib/utils";

import {
  FIELD_DEFAULTS,
  INITIAL_ANSWERS,
  INITIAL_FIELDS,
} from "./workbench/types";

import type {
  AnswerValue,
  FieldType,
  FormFieldItem,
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
  const nextIdRef = useRef(INITIAL_FIELDS.length + 1);

  const [viewMode, setViewMode] = useState<ViewMode>("canvas");
  const [windowState, setWindowState] = useState<WindowState>("normal");

  const [answers, setAnswers] = useState<Record<string, AnswerValue>>(INITIAL_ANSWERS);
  const [submitted, setSubmitted] = useState(false);

  const [placeholderHeight, setPlaceholderHeight] = useState<number | null>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<{
    prevRect: DOMRect;
    fromState: WindowState;
    toState: WindowState;
  } | null>(null);
  const activeAnimationRef = useRef<Animation | null>(null);

  const updateWindowState = useCallback(
    (nextOrUpdater: WindowState | ((prev: WindowState) => WindowState)) => {
      const nextState =
        typeof nextOrUpdater === "function"
          ? nextOrUpdater(windowState)
          : nextOrUpdater;

      if (nextState === windowState) return;

      const el = windowRef.current;
      if (el && (windowState === "maximized" || nextState === "maximized")) {
        if (nextState === "maximized") {
          setPlaceholderHeight(el.offsetHeight);
        }
        flipRef.current = {
          prevRect: el.getBoundingClientRect(),
          fromState: windowState,
          toState: nextState,
        };
      }

      setWindowState(nextState);
    },
    [windowState],
  );

  useLayoutEffect(() => {
    const pending = flipRef.current;
    flipRef.current = null;

    const el = windowRef.current;
    if (!pending || !el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (pending.toState !== "maximized") {
        setPlaceholderHeight(null);
      }
      return;
    }

    const nextRect = el.getBoundingClientRect();
    if (nextRect.width === 0 || nextRect.height === 0) return;

    const dx = pending.prevRect.left - nextRect.left;
    const dy = pending.prevRect.top - nextRect.top;
    const rawSx = pending.prevRect.width / nextRect.width;
    const rawSy = pending.prevRect.height / nextRect.height;

    const fromMinimized = pending.fromState === "minimized";
    const sx = fromMinimized ? Math.max(rawSx, 0.92) : rawSx;
    const sy = fromMinimized ? Math.max(rawSy, 0.92) : rawSy;

    activeAnimationRef.current?.cancel();
    const anim = el.animate(
      [
        {
          transformOrigin: "top left",
          transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
          ...(fromMinimized ? { opacity: 0.75 } : {}),
        },
        {
          transformOrigin: "top left",
          transform: "translate(0px, 0px) scale(1, 1)",
          ...(fromMinimized ? { opacity: 1 } : {}),
        },
      ],
      {
        duration: 320,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    );

    activeAnimationRef.current = anim;
    anim.onfinish = () => {
      if (activeAnimationRef.current === anim) {
        activeAnimationRef.current = null;
      }
      if (pending.toState !== "maximized") {
        setPlaceholderHeight(null);
      }
    };
    anim.oncancel = () => {
      if (activeAnimationRef.current === anim) {
        activeAnimationRef.current = null;
      }
    };
  }, [windowState]);

  useEffect(() => {
    return () => {
      activeAnimationRef.current?.cancel();
    };
  }, []);

  useEffect(() => {
    if (windowState !== "maximized") return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        updateWindowState("normal");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [windowState, updateWindowState]);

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
    updateWindowState("normal");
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
        <div
          aria-hidden="true"
          onClick={() => updateWindowState("normal")}
          className={cn(
            "fixed inset-0 z-40 bg-background/80 backdrop-blur-sm transition-opacity duration-300 ease-out",
            isMaximized
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0",
          )}
        />

        {/* Flow placeholder prevents page height jump while maximized */}
        <div
          style={
            isMaximized && placeholderHeight
              ? { minHeight: placeholderHeight }
              : undefined
          }
        >
          {/* MacBook-style Window Wrapper */}
          <div
            ref={windowRef}
            className={cn(
              "overflow-hidden rounded-2xl border ring-1",
              isMaximized
                ? "fixed inset-4 sm:inset-6 z-50 flex flex-col border-border bg-card shadow-2xl ring-border/30"
                : "border-border/80 bg-card/95 shadow-sm ring-border/20 backdrop-blur-sm transition-shadow duration-300",
            )}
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
                        updateWindowState((prev) =>
                          prev === "minimized" ? "normal" : "minimized",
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
                        updateWindowState((prev) =>
                          prev === "maximized" ? "normal" : "maximized",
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
                          if (isMinimized) updateWindowState("normal");
                        }}
                        className={cn(
                          "flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors",
                          isActive
                            ? "bg-primary text-primary-foreground shadow-2xs"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <Icon className="size-3.5" />
                      </TooltipTrigger>
                      <TooltipContent>{label}</TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            </div>

            {/* Window Body (grid-rows transition for smooth minimize/restore) */}
            <div
              aria-hidden={isMinimized}
              inert={isMinimized}
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                isMinimized
                  ? "pointer-events-none grid-rows-[0fr] opacity-0"
                  : "grid-rows-[1fr] opacity-100",
                isMaximized && !isMinimized && "min-h-0 flex-1",
              )}
            >
              <div
                className={cn(
                  "min-h-0 overflow-hidden",
                  isMaximized && "overflow-y-auto",
                )}
              >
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
            </div>
          </div>
        </div>
      </section>
    </TooltipProvider>
  );
}
