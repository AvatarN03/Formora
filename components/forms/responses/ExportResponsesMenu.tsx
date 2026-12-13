"use client";

import { ChevronDown, Download, FileSpreadsheet, FileText } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function ExportResponsesMenu({
  formId,
  disabled = false,
}: {
  formId: number;
  disabled?: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            size="sm"
            disabled={disabled}
            title={disabled ? "No responses to export yet" : "Export responses"}
            className="h-8 gap-1.5 rounded-lg px-3 text-xs font-medium"
          />
        }
      >
        <Download className="size-3.5" />
        <span>Export</span>
        <ChevronDown className="size-3 opacity-75" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuItem
          render={<a href={`/api/forms/${formId}/responses`} />}
        >
          <FileText className="size-4" />
          <span>Download CSV (.csv)</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          render={<a href={`/api/forms/${formId}/responses?format=excel`} />}
        >
          <FileSpreadsheet className="size-4" />
          <span>Download Excel (.xls)</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
