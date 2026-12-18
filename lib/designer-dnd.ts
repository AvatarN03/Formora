import type { FormElementInstance } from "@/components/builder/FormElements";

export function parseInsertionIndex(targetId: string): number | undefined {
  if (targetId.startsWith("designer-drop-")) {
    return Number(targetId.replace("designer-drop-", ""));
  }
  if (targetId.startsWith("designer-field-")) {
    return Number(targetId.replace("designer-field-", ""));
  }
  if (targetId === "designer-canvas") {
    return undefined;
  }
  return Number.NaN;
}

export function isValidInsertionIndex(
  insertionIndex: number | undefined,
): boolean {
  return (
    insertionIndex === undefined ||
    (Number.isInteger(insertionIndex) && insertionIndex >= 0)
  );
}

export function reorderDesignerElement(
  elements: FormElementInstance[],
  elementId: string,
  insertionIndex: number | undefined,
): FormElementInstance[] {
  const sourceIndex = elements.findIndex(({ id }) => id === elementId);
  if (
    sourceIndex < 0 ||
    (insertionIndex !== undefined && insertionIndex === sourceIndex)
  ) {
    return elements;
  }

  const nextElements = [...elements];
  const [movedElement] = nextElements.splice(sourceIndex, 1);
  if (!movedElement) return elements;

  const rawTarget =
    insertionIndex === undefined
      ? nextElements.length
      : sourceIndex < insertionIndex
        ? insertionIndex - 1
        : insertionIndex;
  const targetIndex = Math.max(0, Math.min(rawTarget, nextElements.length));

  nextElements.splice(targetIndex, 0, movedElement);
  return nextElements;
}

export function insertDesignerElement(
  elements: FormElementInstance[],
  newElement: FormElementInstance,
  insertionIndex: number | undefined,
): FormElementInstance[] {
  const nextElements = [...elements];
  const targetIndex = Math.min(
    insertionIndex ?? nextElements.length,
    nextElements.length,
  );
  nextElements.splice(targetIndex, 0, newElement);
  return nextElements;
}

export function moveDesignerElement(
  elements: FormElementInstance[],
  index: number,
  direction: "up" | "down",
): FormElementInstance[] {
  const targetIndex = direction === "up" ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= elements.length) {
    return elements;
  }

  const next = [...elements];
  const [moved] = next.splice(index, 1);
  if (!moved) return elements;
  next.splice(targetIndex, 0, moved);
  return next;
}

export function duplicateDesignerElement(
  elements: FormElementInstance[],
  index: number,
  newId: string,
): { nextElements: FormElementInstance[]; duplicatedId?: string } {
  const element = elements[index];
  if (!element) {
    return { nextElements: elements };
  }

  const duplicateElement: FormElementInstance = {
    ...element,
    id: newId,
    extraAttributes: element.extraAttributes
      ? structuredClone(element.extraAttributes)
      : undefined,
  };

  const nextElements = [...elements];
  nextElements.splice(index + 1, 0, duplicateElement);
  return { nextElements, duplicatedId: duplicateElement.id };
}
