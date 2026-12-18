"use client";

import Link from "next/link";

import {
  Check,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  MoreVertical,
  Pencil,
} from "lucide-react";

import { useCopyPublicLink } from "@/hooks/use-copy-public-link";
import { useExportResponses } from "@/hooks/use-export-responses";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";

/** Compact mobile actions menu consolidating copy, visit, edit, and export controls. */
export default function MobileResponseActionsMenu({
  formId,
  shareURL,
  published,
  exportDisabled = false,
}: {
  formId: number;
  shareURL: string;
  published: boolean;
  exportDisabled?: boolean;
}) {
  const { copiedKey, copyShareUrl } = useCopyPublicLink();
  const { exportingFormat, isExporting, exportResponses } = useExportResponses(
    formId,
    exportDisabled,
  );
  const copied = copiedKey === shareURL;
  const publicPath = `/f/${shareURL}`;

  return (
    <div className="sm:hidden">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Form actions"
              className="size-8 shrink-0 rounded-lg border-border/70 bg-card/85 text-foreground shadow-2xs hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
            />
          }
        >
          {isExporting ? (
            <Spinner className="size-4 text-primary" />
          ) : (
            <MoreVertical className="size-4" />
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          {published ? (
            <>
              <DropdownMenuItem
                onClick={() =>
                  void copyShareUrl(shareURL, {
                    key: shareURL,
                    successTitle: "Public link copied",
                  })
                }
              >
                {copied ? (
                  <Check className="size-4 text-primary" />
                ) : (
                  <Copy className="size-4" />
                )}
                <span>{copied ? "Link copied" : "Copy public link"}</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                render={
                  <Link href={publicPath} target="_blank" rel="noreferrer" prefetch={false} />
                }
              >
                <ExternalLink className="size-4" />
                <span>Visit public form</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          ) : null}

          <DropdownMenuItem render={<Link href={`/builder/${formId}`} />}>
            <Pencil className="size-4" />
            <span>Edit form</span>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            disabled={exportDisabled || isExporting}
            onClick={() => void exportResponses("csv")}
          >
            {exportingFormat === "csv" ? (
              <Spinner className="size-4" />
            ) : (
              <FileText className="size-4" />
            )}
            <span>Download CSV (.csv)</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={exportDisabled || isExporting}
            onClick={() => void exportResponses("excel")}
          >
            {exportingFormat === "excel" ? (
              <Spinner className="size-4" />
            ) : (
              <FileSpreadsheet className="size-4" />
            )}
            <span>Download Excel (.xls)</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
