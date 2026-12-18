"use client";

import { ChevronDown, Download, FileSpreadsheet, FileText } from "lucide-react";

import { useExportResponses } from "@/hooks/use-export-responses";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";

export default function ExportResponsesMenu({
  formId,
  disabled = false,
}: {
  formId: number;
  disabled?: boolean;
}) {
  const { isExporting, exportResponses } = useExportResponses(formId, disabled);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            size="sm"
            disabled={disabled || isExporting}
            title={disabled ? "No responses to export yet" : "Export responses"}
            className="h-8 gap-1.5 rounded-lg px-3 text-xs font-medium"
          />
        }
      >
        {isExporting ? (
          <Spinner className="size-3.5" />
        ) : (
          <Download className="size-3.5" />
        )}
        <span>{isExporting ? "Exporting..." : "Export"}</span>
        <ChevronDown className="size-3 opacity-75" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuItem
          disabled={isExporting}
          onClick={() => void exportResponses("csv")}
        >
          <FileText className="size-4" />
          <span>Download CSV (.csv)</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={isExporting}
          onClick={() => void exportResponses("excel")}
        >
          <FileSpreadsheet className="size-4" />
          <span>Download Excel (.xls)</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
