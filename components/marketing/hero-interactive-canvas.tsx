import { GripVertical, MousePointer2 } from "lucide-react";

export function HeroInteractiveCanvas() {
  return (
    <div className="hero-interactive-stage relative mx-auto flex w-full max-w-md flex-col items-center justify-center py-4 select-none">
      {/* 2-Element Drag & Drop Stage */}
      <div className="relative h-[200px] w-full">
        {/* Item A (Initially Top, 92px height) */}
        <div className="hero-drag-item-a absolute inset-x-0 top-0 z-10 h-[92px] rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <GripVertical className="size-4 text-muted-foreground/50" />
              <span className="text-sm font-semibold text-foreground">
                Workspace name
              </span>
            </div>
            <span className="font-mono text-[11px] font-medium text-muted-foreground">
              Text
            </span>
          </div>
          <div className="mt-2.5 flex h-8 w-full items-center rounded-lg border border-border/70 bg-secondary/70 px-3 text-xs font-normal text-foreground/80">
            e.g. Acme Design Labs
          </div>
        </div>

        {/* Drop Insertion Line centered in the 16px gap (92px..108px) */}
        <div className="hero-drag-drop-line pointer-events-none absolute inset-x-4 top-[99px] z-20 flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-primary" />
          <div className="h-0.5 flex-1 rounded-full bg-primary/85" />
          <span className="size-1.5 rounded-full bg-primary" />
        </div>

        {/* Item B (Initially Bottom at 108px, Smoothly Dragged to Top) */}
        <div className="hero-drag-item-b absolute inset-x-0 top-[108px] z-10 h-[92px] rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center">
                <GripVertical className="size-4 text-primary" />

                {/* Cursor anchored directly to this grip handle */}
                <div className="hero-drag-cursor pointer-events-none absolute -left-1.5 -top-1.5 z-30">
                  <MousePointer2 className="size-5 rotate-[-15deg] fill-primary text-primary drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]" />
                </div>
              </div>

              <span className="text-sm font-semibold text-foreground">
                Contact email
              </span>
            </div>
            <span className="font-mono text-[11px] font-medium text-muted-foreground">
              Email
            </span>
          </div>
          <div className="mt-2.5 flex h-8 w-full items-center rounded-lg border border-border/70 bg-secondary/70 px-3 text-xs font-normal text-foreground/80">
            alex@acme.ch
          </div>
        </div>
      </div>
    </div>
  );
}
