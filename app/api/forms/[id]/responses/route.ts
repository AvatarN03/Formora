import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { createExcelWorkbook, escapeCsv } from "@/lib/export-utils";
import {
  formatResponseValue,
  getResponseColumns,
  mergeHistoricalResponseColumns,
  parseResponse,
} from "@/lib/response-analytics";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { userId } = await auth();
  if (!userId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { id } = await params;
  const formId = Number(id);
  if (!Number.isSafeInteger(formId) || formId <= 0) {
    return new NextResponse("Invalid form ID", { status: 400 });
  }

  const form = await prisma.form.findFirst({
    where: { id: formId, userId },
    select: {
      name: true,
      content: true,
      publishedContent: true,
      formSubmissions: {
        orderBy: { createdAt: "asc" },
        select: { content: true, createdAt: true },
      },
    },
  });

  if (!form) {
    return new NextResponse("Form not found", { status: 404 });
  }

  const baseColumns = getResponseColumns(form.publishedContent ?? form.content);
  const parsedSubmissions = form.formSubmissions.map((submission) => ({
    createdAt: submission.createdAt,
    response: parseResponse(submission.content),
  }));
  const columns = mergeHistoricalResponseColumns(
    baseColumns,
    parsedSubmissions.map((item) => item.response),
    form.content,
  );
  const header = ["Submitted at", ...columns.map((column) => column.label)];
  const rows = parsedSubmissions.map(({ createdAt, response }) => [
    createdAt.toISOString(),
    ...columns.map((column) => formatResponseValue(response[column.id], "")),
  ]);
  const filenameBase =
    form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "form";
  const format = new URL(request.url).searchParams.get("format");

  if (format === "excel") {
    const sheetName =
      form.name.replace(/[\\/?*[\]:]/g, " ").slice(0, 31).trim() || "Responses";
    const workbook = createExcelWorkbook(
      sheetName,
      header,
      rows,
    );

    return new NextResponse(workbook, {
      headers: {
        "Content-Type": "application/vnd.ms-excel; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filenameBase}-responses.xls"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const csv = [header, ...rows]
    .map((row) => row.map((value) => escapeCsv(value)).join(","))
    .join("\r\n");

  return new NextResponse(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filenameBase}-responses.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
