import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import {
  createExcelWorkbookPrefix,
  createExcelWorkbookRow,
  createExcelWorkbookSuffix,
  escapeCsv,
} from "@/lib/export-utils";
import {
  formatResponseValue,
  getResponseColumns,
  mergeHistoricalResponseColumns,
  parseResponse,
} from "@/lib/response-analytics";

const EXPORT_BATCH_SIZE = 500;

async function discoverExportColumns(
  formId: number,
  baseContent: string,
  fallbackContent: string,
) {
  let columns = getResponseColumns(baseContent);
  let lastId: number | undefined;

  while (true) {
    const batch = await prisma.formSubmission.findMany({
      where: { formId },
      orderBy: { id: "asc" },
      take: EXPORT_BATCH_SIZE,
      ...(lastId !== undefined ? { cursor: { id: lastId }, skip: 1 } : {}),
      select: { id: true, content: true },
    });

    if (batch.length === 0) break;

    columns = mergeHistoricalResponseColumns(
      columns,
      batch.map((submission) => parseResponse(submission.content)),
      fallbackContent,
    );
    lastId = batch[batch.length - 1]!.id;

    if (batch.length < EXPORT_BATCH_SIZE) break;
  }

  return columns;
}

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
      id: true,
      name: true,
      content: true,
      publishedContent: true,
    },
  });

  if (!form) {
    return new NextResponse("Form not found", { status: 404 });
  }

  const columns = await discoverExportColumns(
    form.id,
    form.publishedContent ?? form.content,
    form.content,
  );
  const header = ["Submitted at", ...columns.map((column) => column.label)];
  const filenameBase =
    form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "form";
  const format = new URL(request.url).searchParams.get("format");
  const isExcel = format === "excel";
  const sheetName =
    form.name.replace(/[\\/?*[\]:]/g, " ").slice(0, 31).trim() || "Responses";

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        if (isExcel) {
          controller.enqueue(
            encoder.encode(createExcelWorkbookPrefix(sheetName, header)),
          );
        } else {
          const headerCsv = header.map((value) => escapeCsv(value)).join(",");
          controller.enqueue(encoder.encode(`\uFEFF${headerCsv}`));
        }

        let lastId: number | undefined;
        while (true) {
          const batch = await prisma.formSubmission.findMany({
            where: { formId: form.id },
            orderBy: { id: "asc" },
            take: EXPORT_BATCH_SIZE,
            ...(lastId !== undefined ? { cursor: { id: lastId }, skip: 1 } : {}),
            select: { id: true, content: true, createdAt: true },
          });

          if (batch.length === 0) break;

          let chunk = "";
          for (const submission of batch) {
            const parsed = parseResponse(submission.content);
            const row = [
              submission.createdAt.toISOString(),
              ...columns.map((column) => formatResponseValue(parsed[column.id], "")),
            ];

            if (isExcel) {
              chunk += createExcelWorkbookRow(row);
            } else {
              chunk += `\r\n${row.map((value) => escapeCsv(value)).join(",")}`;
            }
          }

          if (chunk) {
            controller.enqueue(encoder.encode(chunk));
          }

          lastId = batch[batch.length - 1]!.id;
          if (batch.length < EXPORT_BATCH_SIZE) break;
        }

        if (isExcel) {
          controller.enqueue(encoder.encode(createExcelWorkbookSuffix()));
        }

        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });

  if (isExcel) {
    return new NextResponse(stream, {
      headers: {
        "Content-Type": "application/vnd.ms-excel; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filenameBase}-responses.xls"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filenameBase}-responses.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
