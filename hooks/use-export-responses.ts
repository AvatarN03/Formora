"use client";

import { useState } from "react";

import { toast } from "@/components/ui/toast";

export type ExportFormat = "csv" | "excel";

function buildExportUrl(formId: number, format: ExportFormat) {
  return format === "excel"
    ? `/api/forms/${formId}/responses?format=excel`
    : `/api/forms/${formId}/responses`;
}

function getDownloadFilename(
  contentDisposition: string | null,
  format: ExportFormat,
) {
  const match = contentDisposition?.match(/filename="([^"]+)"/i);
  if (match?.[1]) return match[1];
  return format === "excel" ? "responses.xls" : "responses.csv";
}

/** Downloads CSV or Excel exports for a form with loading state and error toast handling. */
export function useExportResponses(formId: number, disabled = false) {
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(
    null,
  );
  const isExporting = exportingFormat !== null;

  const exportResponses = async (format: ExportFormat) => {
    if (disabled || isExporting) return;

    setExportingFormat(format);
    try {
      const response = await fetch(buildExportUrl(formId, format), {
        method: "GET",
        cache: "no-store",
      });

      if (!response.ok) {
        const message = (await response.text()).trim();
        throw new Error(message || "Unable to export responses.");
      }

      const blob = await response.blob();
      const filename = getDownloadFilename(
        response.headers.get("Content-Disposition"),
        format,
      );
      const objectUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      toast.add({
        title: "Unable to export responses",
        description:
          error instanceof Error ? error.message : "Please try again.",
        type: "error",
      });
    } finally {
      setExportingFormat(null);
    }
  };

  return {
    exportingFormat,
    isExporting,
    exportResponses,
  };
}
