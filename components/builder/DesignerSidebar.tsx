"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Search, SlidersHorizontal, X } from "lucide-react";

import {
  ELEMENT_DESCRIPTIONS,
  type ElementCategory,
  type ElementsType,
  type FormElement,
  type FormElementInstance,
} from "@/components/builder/FormElements";
import DesignerSidebarElement from "@/components/builder/DesignerSidebarElement";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "cn";

interface DesignerSidebarProps {
  categories: ElementCategory[];
  selectedElement?: FormElement;
  selectedInstance?: FormElementInstance;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  onAddElement: (type: ElementsType) => void;
  onUpdateElement: (element: FormElementInstance) => void;
  onBack: () => void;
}

const DesignerSidebar = ({
  categories,
  selectedElement,
  selectedInstance,
  mobileOpen = false,
  onMobileClose,
  onAddElement,
  onUpdateElement,
  onBack,
}: DesignerSidebarProps) => {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return categories;

    return categories
      .map((category) => ({
        ...category,
        elements: category.elements.filter((el) => {
          const label = el.designerBtn.label.toLowerCase();
          const type = el.type.toLowerCase();
          const desc = ELEMENT_DESCRIPTIONS[el.type].toLowerCase();
          const cat = category.label.toLowerCase();
          return (
            label.includes(query) ||
            type.includes(query) ||
            desc.includes(query) ||
            cat.includes(query)
          );
        }),
      }))
      .filter((category) => category.elements.length > 0);
  }, [categories, searchQuery]);

  const panelClassName = cn(
    "fixed inset-y-0 left-0 z-50 flex w-[92vw] max-w-sm flex-col gap-5 overflow-y-auto border-r border-border/70 bg-card p-4 shadow-2xl transition-transform duration-200 ease-out sm:p-5",
    mobileOpen
      ? "translate-x-0 pointer-events-auto"
      : "-translate-x-full pointer-events-none",
    "lg:static lg:z-auto lg:w-auto lg:max-w-none lg:translate-x-0 lg:pointer-events-auto lg:bg-muted/15 lg:shadow-none",
    "lg:col-span-4 lg:sticky lg:top-[57px] lg:max-h-[calc(100vh-57px)]",
  );

  if (selectedElement) {
    const PropertiesComponent = selectedElement.propertiesComponent;

    return (
      <aside aria-label="Field properties" className={panelClassName}>
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            className="w-fit gap-2 px-0 text-xs font-semibold text-muted-foreground hover:bg-transparent hover:text-primary"
            onClick={onBack}
          >
            <ArrowLeft className="size-3.5" />
            Back to elements
          </Button>

          {onMobileClose ? (
            <button
              type="button"
              onClick={onMobileClose}
              aria-label="Close properties panel"
              className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border/70 bg-background text-muted-foreground transition-colors hover:text-foreground lg:hidden"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        <div className="border-b border-border/60 pb-3.5">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
            <SlidersHorizontal className="size-3.5" />
            <span>Field Properties</span>
          </div>
          <h3 className="mt-1.5 text-lg font-bold tracking-tight text-foreground">
            {selectedElement.designerBtn.label}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {ELEMENT_DESCRIPTIONS[selectedElement.type]}
          </p>
        </div>

        {selectedInstance ? (
          <PropertiesComponent
            element={selectedInstance}
            updateElement={onUpdateElement}
          />
        ) : null}
      </aside>
    );
  }

  return (
    <aside aria-label="Element palette" className={panelClassName}>
      <div className="space-y-3 border-b border-border/60 pb-4">
        <div className="flex items-center justify-between gap-2 lg:hidden">
          <div className="flex items-center gap-2">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground">
              Element Palette
            </p>
            <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary">
              {categories.reduce((sum, cat) => sum + cat.elements.length, 0)}
            </span>
          </div>

          {onMobileClose ? (
            <button
              type="button"
              onClick={onMobileClose}
              aria-label="Close element palette"
              className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border/70 bg-background text-muted-foreground transition-colors hover:text-foreground lg:hidden"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-0 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search fields & layout..."
            aria-label="Search form elements"
            className="h-9 rounded-none border-0 border-b border-border/70 bg-transparent px-0 pl-6 pr-8 text-sm shadow-none transition-colors placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:ring-0 focus-visible:ring-offset-0"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-0 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {filteredCategories.length > 0 ? (
        <div className="space-y-5">
          {filteredCategories.map((category) => (
            <section key={category.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  <span className="size-1 rounded-full bg-primary/80" aria-hidden="true" />
                  {category.label}
                </h4>
                <span className="rounded-full bg-primary/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold leading-none text-primary">
                  {category.elements.length}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                {category.elements.map((formElement) => (
                  <DesignerSidebarElement
                    key={formElement.type}
                    formElement={formElement}
                    onAdd={() => onAddElement(formElement.type)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/70 bg-background/50 px-4 py-8 text-center">
          <p className="text-xs font-semibold text-foreground">
            No matching elements
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Try searching for &ldquo;text&rdquo;, &ldquo;email&rdquo;, &ldquo;select&rdquo;, or &ldquo;heading&rdquo;.
          </p>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => setSearchQuery("")}
            className="mt-3 rounded-lg border-border/70 hover:border-primary/50 hover:text-primary"
          >
            Clear search
          </Button>
        </div>
      )}
    </aside>
  );
};

export default DesignerSidebar;
