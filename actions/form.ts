"use server";

import { auth } from "@clerk/nextjs/server";
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Prisma } from "@prisma/client";

import prisma from "@/lib/prisma";
import { computeFormRates } from "@/lib/form-metrics";
import { validateContent, validateSubmission } from "@/lib/form-validation";
import {
  getClientIp,
  hashIpAddress,
  isPrefetchRequest,
  isPublicIp,
  RESPONSE_POLICIES,
  type FormResponsePolicy,
} from "@/lib/submission-security";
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
    select: {
      id: true,
      userId: true,
      name: true,
      description: true,
      published: true,
      visits: true,
      submissions: true,
      shareURL: true,
      createdAt: true,
    },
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
    select: {
      id: true,
      name: true,
      description: true,
      published: true,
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
      description: true,
      content: true,
      publishedContent: true,
      visits: true,
      submissions: true,
      shareURL: true,
      published: true,
      responsePolicy: true,
      rateLimitPerHour: true,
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
    },
  });

  if (!form) {
    throw new Error("Published form not found");
  }

  const requestHeaders = await headers();
  if (!isPrefetchRequest(requestHeaders)) {
    await prisma.form.update({
      where: { id: form.id },
      data: { visits: { increment: 1 } },
    });
  }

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
  responsePolicy: FormResponsePolicy,
) => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  if (!RESPONSE_POLICIES.includes(responsePolicy)) {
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

function hashClientIp(ip: string | null) {
  if (!ip) return null;
  return hashIpAddress(ip, getBrowserTokenSecret());
}

function cleanLocationPart(value: unknown) {
  if (typeof value !== "string") return null;

  return value
    .trim()
    .replace(/[\r\n,]+/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, 80) || null;
}

async function getClientLocationLabel(requestHeaders: Headers, ip: string | null) {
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
  if (process.env.SUBMISSION_COOKIE_SECRET) {
    return process.env.SUBMISSION_COOKIE_SECRET;
  }

  const clerkSecret = process.env.CLERK_SECRET_KEY;
  if (!clerkSecret) {
    throw new Error("Submission cookie secret is not configured");
  }

  // Domain-separate fallback key derivation so Clerk's auth key is never used directly as an HMAC key.
  return createHmac("sha256", clerkSecret)
    .update("formora:submission-secret:v1")
    .digest("hex");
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
  if (!token || !signature) return null;

  const expectedSignature = signBrowserToken(token);
  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;

  return timingSafeEqual(sigBuf, expectedBuf) ? token : null;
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

export const getSubmissionStatus = async (
  shareURL: string,
): Promise<{ alreadySubmitted: boolean; reason?: "browser" | "ip" }> => {
  validateShareURL(shareURL);

  const form = await prisma.form.findFirst({
    where: { shareURL, published: true },
    select: { id: true, responsePolicy: true },
  });

  if (!form || form.responsePolicy === "UNLIMITED") {
    return { alreadySubmitted: false };
  }

  const cookieStore = await cookies();
  const browserToken = readSignedBrowserToken(cookieStore);
  const browserTokenHash = browserToken ? hashSubmissionKey(browserToken) : null;

  if (form.responsePolicy === "ONE_PER_IP") {
    const ipHash = hashClientIp(getClientIp(await headers()));

    if (ipHash) {
      const existingByIp = await prisma.formSubmission.findFirst({
        where: { formId: form.id, ipHash },
        select: { id: true },
      });
      if (existingByIp) {
        return { alreadySubmitted: true, reason: "ip" };
      }
    }
  }

  if (!browserTokenHash) {
    return { alreadySubmitted: false };
  }

  const existingByBrowser = await prisma.formSubmission.findFirst({
    where: {
      formId: form.id,
      browserTokenHash,
    },
    select: { id: true },
  });

  return existingByBrowser
    ? { alreadySubmitted: true, reason: "browser" }
    : { alreadySubmitted: false };
};

export const submitForm = async (
  shareURL: string,
  content: string,
  submissionKey: string,
): Promise<{ duplicate: boolean; reason?: "browser" | "ip"; submissionId?: number }> => {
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
  const clientIp = getClientIp(requestHeaders);
  const ipHash = hashClientIp(clientIp);
  const locationLabel = await getClientLocationLabel(requestHeaders, clientIp);

  const existingSubmission = await prisma.formSubmission.findFirst({
    where: { formId: form.id, submissionKeyHash },
    select: { id: true },
  });
  if (existingSubmission) {
    return {
      duplicate: true,
      reason: form.responsePolicy === "ONE_PER_IP" ? "ip" : "browser",
    };
  }

  const isRestrictedPolicy =
    form.responsePolicy === "ONE_PER_BROWSER" || form.responsePolicy === "ONE_PER_IP";
  const cookieStore = await cookies();
  const browserTokenHash = isRestrictedPolicy
    ? hashSubmissionKey(readOrCreateBrowserToken(cookieStore))
    : null;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Serialize concurrent submissions from the same IP so strict IP limits
      // and hourly rate limits cannot be bypassed by parallel requests.
      if (ipHash && (form.responsePolicy === "ONE_PER_IP" || form.rateLimitPerHour > 0)) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${form.id}::int4, hashtext(${ipHash}))`;
      }

      if (form.responsePolicy === "ONE_PER_IP") {
        if (!ipHash) {
          throw new Error(
            "Unable to verify your network address for this form's one-response-per-IP policy.",
          );
        }

        const existingByIp = await tx.formSubmission.findFirst({
          where: { formId: form.id, ipHash },
          select: { id: true },
        });
        if (existingByIp) {
          return { duplicate: true as const, reason: "ip" as const };
        }

        if (browserTokenHash) {
          const existingByBrowser = await tx.formSubmission.findFirst({
            where: { formId: form.id, browserTokenHash },
            select: { id: true },
          });
          if (existingByBrowser) {
            return { duplicate: true as const, reason: "browser" as const };
          }
        }
      } else if (ipHash && form.rateLimitPerHour > 0) {
        const windowStart = new Date(Date.now() - 60 * 60 * 1000);
        const recentSubmissions = await tx.formSubmission.count({
          where: {
            formId: form.id,
            ipHash,
            createdAt: { gte: windowStart },
          },
        });

        if (recentSubmissions >= form.rateLimitPerHour) {
          throw new Error(
            "This form has reached its hourly response limit for your network. Please try again later.",
          );
        }
      }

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

      return { duplicate: false as const, submissionId: submission.id };
    });

    if (!result.duplicate) {
      revalidatePath(`/forms/${form.id}`);
      revalidatePath("/console");
    }
    return result;
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      if (form.responsePolicy === "ONE_PER_IP" && browserTokenHash) {
        const existingByBrowser = await prisma.formSubmission.findFirst({
          where: { formId: form.id, browserTokenHash },
          select: { id: true },
        });
        if (existingByBrowser) {
          return { duplicate: true, reason: "browser" };
        }
      }

      return {
        duplicate: true,
        reason: form.responsePolicy === "ONE_PER_IP" ? "ip" : "browser",
      };
    }

    throw error;
  }
};
