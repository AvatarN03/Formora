"use server";

import { auth } from "@clerk/nextjs/server";
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { isIP } from "node:net";
import { Prisma } from "@prisma/client";

import prisma from "@/lib/prisma";
import { computeFormRates } from "@/lib/form-metrics";
import { validateContent, validateSubmission } from "@/lib/form-validation";
import {
  FORM_DESCRIPTION_MAX_LENGTH,
  formDescriptionSchema,
  formSchema,
  type FormValues,
} from "@/schemas/form";

function parseFormId(id: string) {
  const formId = Number(id);
  if (!Number.isSafeInteger(formId) || formId <= 0) {
    throw new Error("Form not found");
  }
  return formId;
}

function isUniqueConstraintError(error: unknown) {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    return true;
  }

  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23505",
  );
}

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

export async function getForms(userId: string) {
  const { userId: authenticatedUserId } = await auth();

  if (!authenticatedUserId || authenticatedUserId !== userId) {
    throw new Error("Unauthorized");
  }

  return prisma.form.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export const createForm = async (data: FormValues) => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }


  const validation = formSchema.safeParse(data);

  if (!validation.success) {
    throw new Error(validation.error.issues[0]?.message ?? "Invalid form data");
  }

  try {
    const form = await prisma.form.create({
      data: {
        userId,
        name: validation.data.name,
        description: validation.data.description ?? "",
      },
    });

    if (!form) {
      throw new Error("Failed to create form");
    }

    revalidatePath("/console");
    return form.id;
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error("A form with this name already exists.");
    }
    throw error;
  }
}


export const getFormById = async (id: string) => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const formId = parseFormId(id);
  const form = await prisma.form.findUnique({
    where: { id: formId, userId },
  });

  if (!form) {
    throw new Error("Form not found");
  }

  return form;
};

export const getFormResponses = async (id: string) => {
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
      content: true,
      publishedContent: true,
      visits: true,
      submissions: true,
      shareURL: true,
      published: true,
      formSubmissions: {
        orderBy: { createdAt: "desc" },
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

  return {
    ...form,
    content: form.publishedContent ?? form.content,
  };
};

export const getPublishedFormByShareURL = async (shareURL: string) => {
  const form = await prisma.form.findFirst({
    where: { shareURL, published: true },
  });

  if (!form) {
    throw new Error("Published form not found");
  }

  await prisma.form.update({
    where: { id: form.id },
    data: { visits: { increment: 1 } },
  });

  return form;
};

export const updateFormName = async (id: string, name: string) => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const formId = parseFormId(id);
  const validation = formSchema.shape.name.safeParse(name);
  if (!validation.success) {
    throw new Error(validation.error.issues[0]?.message ?? "Form name is required");
  }
  const trimmedName = validation.data;

  try {
    const form = await prisma.form.updateMany({
      where: { id: formId, userId },
      data: { name: trimmedName },
    });

    if (form.count === 0) {
      throw new Error("Form not found");
    }
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error("A form with this name already exists.");
    }
    throw error;
  }

  revalidatePath(`/builder/${id}`);
  revalidatePath(`/builder/${id}/preview`);
  revalidatePath(`/forms/${id}`);
  revalidatePath("/console");
  return trimmedName;
};

export const updateFormDescription = async (id: string, description: string) => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const formId = parseFormId(id);
  const validation = formDescriptionSchema.safeParse(description);

  if (!validation.success) {
    throw new Error(
      validation.error.issues[0]?.message ??
        `Description must be ${FORM_DESCRIPTION_MAX_LENGTH} characters or less.`,
    );
  }

  const trimmedDescription = validation.data;

  const result = await prisma.form.updateMany({
    where: { id: formId, userId },
    data: { description: trimmedDescription },
  });

  if (result.count === 0) {
    throw new Error("Form not found");
  }

  revalidatePath(`/builder/${id}`);
  revalidatePath(`/builder/${id}/preview`);
  revalidatePath("/console");
  return trimmedDescription;
};

export const unpublishForm = async (id: string) => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const formId = parseFormId(id);
  const result = await prisma.form.updateMany({
    where: { id: formId, userId },
    data: { published: false },
  });

  if (result.count === 0) {
    throw new Error("Form not found");
  }

  revalidatePath(`/builder/${id}`);
  revalidatePath(`/builder/${id}/preview`);
  revalidatePath(`/forms/${id}`);
  revalidatePath("/console");
};

export const deleteForm = async (id: string) => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const formId = parseFormId(id);
  const result = await prisma.form.deleteMany({
    where: { id: formId, userId },
  });

  if (result.count === 0) {
    throw new Error("Form not found");
  }

  revalidatePath("/console");
};

export const duplicateForm = async (id: string) => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const formId = parseFormId(id);
  const source = await prisma.form.findFirst({
    where: { id: formId, userId },
  });

  if (!source) {
    throw new Error("Form not found");
  }

  const existingForms = await prisma.form.findMany({
    where: { userId },
    select: { name: true },
  });
  const existingNames = new Set(existingForms.map((item) => item.name));

  let copyName = `${source.name} (Copy)`;
  let suffix = 2;
  while (existingNames.has(copyName)) {
    copyName = `${source.name} (Copy ${suffix})`;
    suffix += 1;
  }

  const created = await prisma.form.create({
    data: {
      userId,
      name: copyName,
      description: source.description,
      content: source.content,
      responsePolicy: source.responsePolicy,
      rateLimitPerHour: source.rateLimitPerHour,
      published: false,
    },
    select: { id: true },
  });

  revalidatePath("/console");
  return created.id;
};

export const updateFormResponsePolicy = async (
  id: string,
  responsePolicy: "UNLIMITED" | "ONE_PER_BROWSER",
) => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  if (responsePolicy !== "UNLIMITED" && responsePolicy !== "ONE_PER_BROWSER") {
    throw new Error("Invalid response policy");
  }

  const formId = parseFormId(id);
  const result = await prisma.form.updateMany({
    where: { id: formId, userId },
    data: { responsePolicy },
  });

  if (result.count === 0) {
    throw new Error("Form not found");
  }

  revalidatePath(`/builder/${id}`);
  revalidatePath("/console");
};

export const updateFormRateLimit = async (id: string, rateLimitPerHour: number) => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  if (!Number.isInteger(rateLimitPerHour) || rateLimitPerHour < 0 || rateLimitPerHour > 100) {
    throw new Error("Invalid rate limit");
  }

  const formId = parseFormId(id);
  const result = await prisma.form.updateMany({
    where: { id: formId, userId },
    data: { rateLimitPerHour },
  });

  if (result.count === 0) {
    throw new Error("Form not found");
  }

  revalidatePath(`/builder/${id}`);
  revalidatePath("/console");
};

const shareURLPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validateShareURL(shareURL: string) {
  if (typeof shareURL !== "string" || !shareURLPattern.test(shareURL)) {
    throw new Error("Invalid form link");
  }
}

export const saveFormContent = async (id: string, content: string) => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const formId = parseFormId(id);
  validateContent(content);

  const result = await prisma.form.updateMany({
    where: { id: formId, userId },
    data: { content },
  });

  if (result.count === 0) {
    throw new Error("Form not found");
  }

  revalidatePath(`/builder/${id}`);
  revalidatePath(`/builder/${id}/preview`);
};

export const publishForm = async (id: string, content: string) => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const formId = parseFormId(id);
  validateContent(content, true);

  const shareURL = await prisma.$transaction(async (tx) => {
    const form = await tx.form.findFirst({
      where: { id: formId, userId },
      select: { id: true, shareURL: true },
    });

    if (!form) {
      throw new Error("Form not found");
    }

    await tx.form.update({
      where: { id: form.id },
      data: {
        content,
        publishedContent: content,
        published: true,
      },
    });

    return form.shareURL;
  });

  revalidatePath(`/builder/${id}`);
  revalidatePath(`/builder/${id}/preview`);
  revalidatePath("/console");

  return shareURL;
};

function hashSubmissionKey(submissionKey: string) {
  return createHash("sha256").update(submissionKey).digest("hex");
}

function getClientIpHash(requestHeaders: Headers) {
  const ip = getClientIp(requestHeaders);
  if (!ip) return null;

  return createHmac("sha256", getBrowserTokenSecret())
    .update(`formora-ip:${ip}`)
    .digest("hex");
}

function getClientIp(requestHeaders: Headers) {
  const platformIp =
    requestHeaders.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    requestHeaders.get("cf-connecting-ip")?.trim() ||
    requestHeaders.get("x-real-ip")?.trim();

  if (platformIp) return platformIp;
  if (process.env.TRUST_PROXY_IP_HEADERS === "false") return null;

  const forwardedFor = requestHeaders.get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() || null;
}

function isPublicIp(ip: string) {
  const normalized = ip.trim().replace(/^\[|\]$/g, "").toLowerCase();
  if (!isIP(normalized)) return false;

  if (normalized.startsWith("::ffff:") && normalized.includes(".")) {
    return isPublicIp(normalized.slice("::ffff:".length));
  }

  if (normalized.includes(".")) {
    const octets = normalized.split(".").map(Number);
    const [first, second] = octets;
    return !(
      first === 0 ||
      first === 10 ||
      first === 127 ||
      (first === 169 && second === 254) ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && second === 168)
    );
  }

  return !(
    normalized === "::1" ||
    normalized === "::" ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    normalized.startsWith("fe8") ||
    normalized.startsWith("fe9") ||
    normalized.startsWith("fea") ||
    normalized.startsWith("feb")
  );
}

function cleanLocationPart(value: unknown) {
  if (typeof value !== "string") return null;

  return value
    .trim()
    .replace(/[\r\n,]+/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, 80) || null;
}

async function getClientLocationLabel(requestHeaders: Headers) {
  const readHeader = (...names: string[]) => {
    for (const name of names) {
      const value = requestHeaders.get(name)?.trim();
      if (value) {
        try {
          return cleanLocationPart(decodeURIComponent(value));
        } catch {
          return cleanLocationPart(value);
        }
      }
    }
    return null;
  };

  const city = readHeader("x-vercel-ip-city", "cf-ipcity", "x-geo-city", "x-city");
  const region = readHeader("x-vercel-ip-country-region", "x-geo-region");
  const country = readHeader("x-vercel-ip-country", "cf-ipcountry", "x-country-code");
  const providerLabel = [city, region, country].filter(Boolean).join(", ");
  if (providerLabel) return providerLabel;

  const ip = getClientIp(requestHeaders);
  if (!ip) return process.env.NODE_ENV === "development" ? "Local/private network" : null;
  if (!isPublicIp(ip)) return "Local/private network";
  if (process.env.ENABLE_EXTERNAL_IP_GEO !== "true") return null;

  try {
    const response = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
      cache: "no-store",
      signal: AbortSignal.timeout(800),
    });
    if (!response.ok) return null;

    const data = (await response.json()) as {
      city?: unknown;
      region?: unknown;
      country_name?: unknown;
    };
    return [cleanLocationPart(data.city), cleanLocationPart(data.region), cleanLocationPart(data.country_name)]
      .filter(Boolean)
      .join(", ") || null;
  } catch {
    return null;
  }
}

const browserTokenCookieName = "formora_browser_token";

function getBrowserTokenSecret() {
  const secret = process.env.SUBMISSION_COOKIE_SECRET ?? process.env.CLERK_SECRET_KEY;
  if (!secret) {
    throw new Error("Submission cookie secret is not configured");
  }
  return secret;
}

function signBrowserToken(token: string) {
  return createHmac("sha256", getBrowserTokenSecret()).update(token).digest("hex");
}

function readSignedBrowserToken(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  const stored = cookieStore.get(browserTokenCookieName)?.value;
  if (!stored) return null;

  const separator = stored.lastIndexOf(".");
  const token = separator > 0 ? stored.slice(0, separator) : "";
  const signature = separator > 0 ? stored.slice(separator + 1) : "";

  return token && signature === signBrowserToken(token) ? token : null;
}

function readOrCreateBrowserToken(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  const existingToken = readSignedBrowserToken(cookieStore);
  if (existingToken) return existingToken;

  const token = randomBytes(32).toString("hex");
  cookieStore.set(browserTokenCookieName, `${token}.${signBrowserToken(token)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return token;
}

export const getSubmissionStatus = async (shareURL: string) => {
  validateShareURL(shareURL);
  const cookieStore = await cookies();
  const browserToken = readSignedBrowserToken(cookieStore);
  if (!browserToken) return { alreadySubmitted: false };

  const form = await prisma.form.findFirst({
    where: { shareURL, published: true },
    select: { id: true, responsePolicy: true },
  });

  if (!form || form.responsePolicy !== "ONE_PER_BROWSER") {
    return { alreadySubmitted: false };
  }

  const existing = await prisma.formSubmission.findFirst({
    where: {
      formId: form.id,
      browserTokenHash: hashSubmissionKey(browserToken),
    },
    select: { id: true },
  });

  return { alreadySubmitted: Boolean(existing) };
};

export const submitForm = async (
  shareURL: string,
  content: string,
  submissionKey: string,
) => {
  validateShareURL(shareURL);

  if (
    typeof submissionKey !== "string" ||
    submissionKey.length < 16 ||
    submissionKey.length > 200
  ) {
    throw new Error("Invalid submission key");
  }

  const form = await prisma.form.findFirst({
    where: { shareURL, published: true },
    select: {
      id: true,
      content: true,
      publishedContent: true,
      responsePolicy: true,
      rateLimitPerHour: true,
    },
  });

  if (!form) {
    throw new Error("Form not found");
  }

  const activeFormContent = form.publishedContent ?? form.content;
  const validatedContent = validateSubmission(activeFormContent, content);
  const submissionKeyHash = hashSubmissionKey(submissionKey);
  const requestHeaders = await headers();
  const ipHash = getClientIpHash(requestHeaders);
  const locationLabel = await getClientLocationLabel(requestHeaders);

  const existingSubmission = await prisma.formSubmission.findFirst({
    where: { formId: form.id, submissionKeyHash },
    select: { id: true },
  });
  if (existingSubmission) {
    return { duplicate: true };
  }

  if (ipHash && form.rateLimitPerHour > 0) {
    const windowStart = new Date(Date.now() - 60 * 60 * 1000);
    const recentSubmissions = await prisma.formSubmission.count({
      where: {
        formId: form.id,
        ipHash,
        createdAt: { gte: windowStart },
      },
    });

    if (recentSubmissions >= form.rateLimitPerHour) {
      throw new Error("This form has reached its hourly response limit for your network. Please try again later.");
    }
  }

  const cookieStore = await cookies();
  const browserTokenHash =
    form.responsePolicy === "ONE_PER_BROWSER"
      ? hashSubmissionKey(readOrCreateBrowserToken(cookieStore))
      : null;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const submission = await tx.formSubmission.create({
        data: {
          formId: form.id,
          content: validatedContent,
          submissionKeyHash,
          browserTokenHash,
          ipHash,
          locationLabel,
        },
        select: { id: true },
      });

      await tx.form.update({
        where: { id: form.id },
        data: { submissions: { increment: 1 } },
      });

      return { duplicate: false, submissionId: submission.id };
    });

    revalidatePath(`/forms/${form.id}`);
    revalidatePath("/console");
    return result;
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { duplicate: true };
    }

    throw error;
  }
};
