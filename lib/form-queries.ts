import "server-only";

import { cache } from "react";
import { headers } from "next/headers";

import { auth } from "@clerk/nextjs/server";

import prisma from "@/lib/prisma";
import { isFormExpired } from "@/lib/form-expiry";
import { computeFormRates } from "@/lib/form-metrics";
import { parseFormId, validateShareURL } from "@/lib/form-validation";
import { isPrefetchRequest } from "@/lib/submission-security";

export async function getFormStats(userId: string) {
  const { userId: authenticatedUserId } = await auth();

  if (!authenticatedUserId || authenticatedUserId !== userId) {
    throw new Error("Unauthorized");
  }

  const stats = await prisma.form.aggregate({
    where: { userId },
    _sum: {
      visits: true,
      submissions: true,
    },
    _count: {
      id: true,
    },
  });

  const totalForms = stats._count.id ?? 0;
  const totalVisits = stats._sum.visits ?? 0;
  const totalSubmissions = stats._sum.submissions ?? 0;
  const { completionRate: submissionRate, bounceRate } = computeFormRates(
    totalVisits,
    totalSubmissions,
  );

  return {
    totalForms,
    totalVisits,
    totalSubmissions,
    submissionRate,
    bounceRate,
  };
}

/** Returns total and currently live (published and non-expired) form counts for a user. */
export const getUserFormCounts = cache(async (userId: string) => {
  const { userId: authenticatedUserId } = await auth();

  if (!authenticatedUserId || authenticatedUserId !== userId) {
    throw new Error("Unauthorized");
  }

  const now = new Date();
  const [totalForms, publishedForms] = await Promise.all([
    prisma.form.count({ where: { userId } }),
    prisma.form.count({
      where: {
        userId,
        published: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
    }),
  ]);

  return { totalForms, publishedForms };
});

export async function getForms(userId: string) {
  const { userId: authenticatedUserId } = await auth();

  if (!authenticatedUserId || authenticatedUserId !== userId) {
    throw new Error("Unauthorized");
  }

  return prisma.form.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      userId: true,
      name: true,
      description: true,
      published: true,
      expiresAt: true,
      visits: true,
      submissions: true,
      shareURL: true,
      createdAt: true,
    },
  });
}

export async function getFormById(id: string) {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const formId = parseFormId(id);
  const form = await prisma.form.findUnique({
    where: { id: formId, userId },
    select: {
      id: true,
      name: true,
      description: true,
      published: true,
      expiresAt: true,
      responsePolicy: true,
      rateLimitPerHour: true,
      content: true,
      publishedContent: true,
    },
  });

  if (!form) {
    throw new Error("Form not found");
  }

  return form;
}

const MAX_DASHBOARD_SUBMISSIONS = 5_000;

export async function getFormResponses(id: string) {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const formId = parseFormId(id);
  const form = await prisma.form.findFirst({
    where: { id: formId, userId },
    select: {
      id: true,
      name: true,
      description: true,
      content: true,
      publishedContent: true,
      visits: true,
      submissions: true,
      shareURL: true,
      published: true,
      expiresAt: true,
      responsePolicy: true,
      rateLimitPerHour: true,
      _count: {
        select: { formSubmissions: true },
      },
      formSubmissions: {
        orderBy: { createdAt: "desc" },
        take: MAX_DASHBOARD_SUBMISSIONS,
        select: {
          id: true,
          content: true,
          createdAt: true,
          ipHash: true,
          locationLabel: true,
        },
      },
    },
  });

  if (!form) {
    throw new Error("Form not found");
  }

  const totalSubmissionCount = form._count.formSubmissions;

  return {
    ...form,
    draftContent: form.content,
    content: form.publishedContent ?? form.content,
    totalSubmissionCount,
    isTruncated: totalSubmissionCount > form.formSubmissions.length,
  };
}

export async function getPublishedFormByShareURL(shareURL: string) {
  validateShareURL(shareURL);

  const form = await prisma.form.findFirst({
    where: { shareURL, published: true },
    select: {
      id: true,
      name: true,
      description: true,
      content: true,
      publishedContent: true,
      responsePolicy: true,
      rateLimitPerHour: true,
      expiresAt: true,
    },
  });

  if (!form) {
    throw new Error("Published form not found");
  }

  const expired = isFormExpired(form.expiresAt);
  const requestHeaders = await headers();
  if (!expired && !isPrefetchRequest(requestHeaders)) {
    await prisma.form.update({
      where: { id: form.id },
      data: { visits: { increment: 1 } },
    });
  }

  return {
    ...form,
    isExpired: expired,
  };
}

/** Read-only form title lookup for authenticated dashboard metadata (no content or submission payload). */
export const getFormMetadataById = cache(async (id: string) => {
  const { userId } = await auth();
  if (!userId) {
    return null;
  }

  let formId: number;
  try {
    formId = parseFormId(id);
  } catch {
    return null;
  }

  return prisma.form.findUnique({
    where: { id: formId, userId },
    select: {
      name: true,
      description: true,
    },
  });
});

/** Read-only published form metadata lookup so `generateMetadata` never increments visit counts. */
export const getPublishedFormMetadata = cache(async (shareURL: string) => {
  try {
    validateShareURL(shareURL);
  } catch {
    return null;
  }

  return prisma.form.findFirst({
    where: { shareURL, published: true },
    select: {
      name: true,
      description: true,
      expiresAt: true,
    },
  });
});
