"use server";

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";

import { auth } from "@clerk/nextjs/server";
import { Prisma } from "@prisma/client";

import {
  formExpirySchema,
  isFormExpired,
  resolveExpiresAt,
  type FormExpiryInput,
} from "@/lib/form-expiry";
import {
  assertCanCreateForm,
  assertCanPublishForm,
  buildDuplicateFormName,
} from "@/lib/form-limits";
import {
  parseFormId,
  validateContent,
  validateShareURL,
  validateSubmission,
} from "@/lib/form-validation";
import prisma from "@/lib/prisma";
import {
  ONE_HOUR_MS,
  computeRetryAfterSeconds,
  formatRetryAfterMessage,
  getClientIp,
  hashIpAddress,
  isPublicIp,
  RESPONSE_POLICIES,
  type FormResponsePolicy,
} from "@/lib/submission-security";
import {
  FORM_DESCRIPTION_MAX_LENGTH,
  FORM_NAME_MAX_LENGTH,
  formDescriptionSchema,
  formSchema,
  type FormValues,
} from "@/schemas/form";

async function lockUserFormQuota(tx: Prisma.TransactionClient, userId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`form_quota:${userId}`})::bigint)`;
}

async function assertUserCanCreateFormInTx(
  tx: Prisma.TransactionClient,
  userId: string,
) {
  await lockUserFormQuota(tx, userId);
  const totalCount = await tx.form.count({ where: { userId } });
  assertCanCreateForm(totalCount);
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
    const form = await prisma.$transaction(async (tx) => {
      await assertUserCanCreateFormInTx(tx, userId);

      return tx.form.create({
        data: {
          userId,
          name: validation.data.name,
          description: validation.data.description ?? "",
        },
      });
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
  revalidatePath(`/forms/${id}`);
  revalidatePath("/console");
  return trimmedDescription;
};

export const unpublishForm = async (id: string) => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const formId = parseFormId(id);
  const form = await prisma.form.findFirst({
    where: { id: formId, userId },
    select: { id: true, shareURL: true },
  });

  if (!form) {
    throw new Error("Form not found");
  }

  await prisma.form.update({
    where: { id: form.id },
    data: { published: false, expiresAt: null },
  });

  revalidatePath(`/builder/${id}`);
  revalidatePath(`/builder/${id}/preview`);
  revalidatePath(`/forms/${id}`);
  revalidatePath("/console");
  revalidatePath(`/f/${form.shareURL}`);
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
    select: {
      name: true,
      description: true,
      content: true,
      responsePolicy: true,
      rateLimitPerHour: true,
    },
  });

  if (!source) {
    throw new Error("Form not found");
  }

  const existingForms = await prisma.form.findMany({
    where: { userId },
    select: { name: true },
  });
  const existingNames = new Set(existingForms.map((item) => item.name));

  let suffixNumber: number | null = null;
  let copyName = buildDuplicateFormName(
    source.name,
    suffixNumber,
    FORM_NAME_MAX_LENGTH,
  );
  while (existingNames.has(copyName)) {
    suffixNumber = suffixNumber === null ? 2 : suffixNumber + 1;
    copyName = buildDuplicateFormName(
      source.name,
      suffixNumber,
      FORM_NAME_MAX_LENGTH,
    );
  }

  const maxAttempts = 5;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      const created = await prisma.$transaction(async (tx) => {
        await assertUserCanCreateFormInTx(tx, userId);

        return tx.form.create({
          data: {
            userId,
            name: copyName,
            description: source.description,
            content: source.content,
            responsePolicy: source.responsePolicy,
            rateLimitPerHour: source.rateLimitPerHour,
            published: false,
            expiresAt: null,
          },
          select: { id: true },
        });
      });

      revalidatePath("/console");
      return created.id;
    } catch (error) {
      if (!isUniqueConstraintError(error) || attempt === maxAttempts - 1) {
        if (isUniqueConstraintError(error)) {
          throw new Error("Could not generate a unique copy name. Please try again.");
        }
        throw error;
      }

      existingNames.add(copyName);
      do {
        suffixNumber = suffixNumber === null ? 2 : suffixNumber + 1;
        copyName = buildDuplicateFormName(
          source.name,
          suffixNumber,
          FORM_NAME_MAX_LENGTH,
        );
      } while (existingNames.has(copyName));
    }
  }

  throw new Error("Could not generate a unique copy name. Please try again.");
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
  revalidatePath(`/forms/${id}`);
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
  revalidatePath(`/forms/${id}`);
  revalidatePath("/console");
};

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

export const publishForm = async (
  id: string,
  content: string,
  expiry: FormExpiryInput,
): Promise<{ shareURL: string; expiresAt: Date | null }> => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const parsedExpiry = formExpirySchema.safeParse(expiry);
  if (!parsedExpiry.success) {
    throw new Error(
      parsedExpiry.error.issues[0]?.message ?? "Invalid expiry configuration.",
    );
  }

  const formId = parseFormId(id);
  validateContent(content, true);

  const now = new Date();
  const expiresAt = resolveExpiresAt(parsedExpiry.data, now);

  const shareURL = await prisma.$transaction(async (tx) => {
    await lockUserFormQuota(tx, userId);

    const form = await tx.form.findFirst({
      where: { id: formId, userId },
      select: { id: true, shareURL: true, published: true, expiresAt: true },
    });

    if (!form) {
      throw new Error("Form not found");
    }

    const isAlreadyLive = form.published && !isFormExpired(form.expiresAt, now);
    if (!isAlreadyLive) {
      const liveCount = await tx.form.count({
        where: {
          userId,
          published: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
      });
      assertCanPublishForm(liveCount, false);
    }

    await tx.form.update({
      where: { id: form.id },
      data: {
        content,
        publishedContent: content,
        published: true,
        expiresAt,
      },
    });

    return form.shareURL;
  });

  revalidatePath(`/builder/${id}`);
  revalidatePath(`/builder/${id}/preview`);
  revalidatePath(`/forms/${id}`);
  revalidatePath("/console");
  revalidatePath(`/f/${shareURL}`);

  return { shareURL, expiresAt };
};

export const updateFormExpiry = async (
  id: string,
  expiry: FormExpiryInput,
): Promise<{ expiresAt: Date | null }> => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const parsedExpiry = formExpirySchema.safeParse(expiry);
  if (!parsedExpiry.success) {
    throw new Error(
      parsedExpiry.error.issues[0]?.message ?? "Invalid expiry configuration.",
    );
  }

  const formId = parseFormId(id);
  const now = new Date();
  const expiresAt = resolveExpiresAt(parsedExpiry.data, now);

  const shareURL = await prisma.$transaction(async (tx) => {
    await lockUserFormQuota(tx, userId);

    const form = await tx.form.findFirst({
      where: { id: formId, userId },
      select: { id: true, shareURL: true, published: true, expiresAt: true },
    });

    if (!form) {
      throw new Error("Form not found");
    }

    if (!form.published) {
      throw new Error("Publish the form before setting an expiry date.");
    }

    const isAlreadyLive = !isFormExpired(form.expiresAt, now);
    if (!isAlreadyLive) {
      const liveCount = await tx.form.count({
        where: {
          userId,
          published: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
      });
      assertCanPublishForm(liveCount, false);
    }

    await tx.form.update({
      where: { id: form.id },
      data: { expiresAt },
    });

    return form.shareURL;
  });

  revalidatePath(`/builder/${id}`);
  revalidatePath(`/builder/${id}/preview`);
  revalidatePath(`/forms/${id}`);
  revalidatePath("/console");
  revalidatePath(`/f/${shareURL}`);

  return { expiresAt };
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
const rateLimitCookiePrefix = "formora_rl_";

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

function verifySignedPayload(stored: string | undefined): string | null {
  if (!stored) return null;

  const separator = stored.lastIndexOf(".");
  const payload = separator > 0 ? stored.slice(0, separator) : "";
  const signature = separator > 0 ? stored.slice(separator + 1) : "";
  if (!payload || !signature) return null;

  const expectedSignature = signBrowserToken(payload);
  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;

  return timingSafeEqual(sigBuf, expectedBuf) ? payload : null;
}

function readSignedBrowserToken(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return verifySignedPayload(cookieStore.get(browserTokenCookieName)?.value);
}

function readSignedRateLimitTimestamps(
  cookieStore: Awaited<ReturnType<typeof cookies>>,
  formId: number,
  nowMs: number,
): number[] {
  const payload = verifySignedPayload(
    cookieStore.get(`${rateLimitCookiePrefix}${formId}`)?.value,
  );
  if (!payload) return [];

  try {
    const parsed: unknown = JSON.parse(payload);
    if (!Array.isArray(parsed)) return [];
    const windowStart = nowMs - ONE_HOUR_MS;
    return parsed.filter(
      (ts): ts is number =>
        typeof ts === "number" &&
        Number.isFinite(ts) &&
        ts >= windowStart &&
        ts <= nowMs + 5_000,
    );
  } catch {
    return [];
  }
}

function writeSignedRateLimitTimestamps(
  cookieStore: Awaited<ReturnType<typeof cookies>>,
  formId: number,
  timestamps: number[],
) {
  const payload = JSON.stringify(timestamps);
  cookieStore.set(
    `${rateLimitCookiePrefix}${formId}`,
    `${payload}.${signBrowserToken(payload)}`,
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60,
      path: "/",
    },
  );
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

export type SubmissionStatusResult = {
  alreadySubmitted: boolean;
  reason?: "browser" | "ip";
  networkUnverified?: boolean;
  expired?: boolean;
  notFound?: boolean;
  rateLimited?: boolean;
  retryAfterSeconds?: number;
};

export type SubmitFormResult =
  | { status: "submitted"; duplicate: false; submissionId: number }
  | { status: "duplicate"; duplicate: true; reason: "browser" | "ip" }
  | { status: "expired"; duplicate: false }
  | {
      status: "rate_limited";
      duplicate: false;
      retryAfterSeconds: number;
      message: string;
    }
  | { status: "network_unverified"; duplicate: false }
  | { status: "error"; duplicate: false; message: string };

export const getSubmissionStatus = async (
  shareURL: string,
): Promise<SubmissionStatusResult> => {
  validateShareURL(shareURL);

  const form = await prisma.form.findFirst({
    where: { shareURL, published: true },
    select: {
      id: true,
      responsePolicy: true,
      rateLimitPerHour: true,
      expiresAt: true,
    },
  });

  if (!form) {
    return { alreadySubmitted: false, notFound: true };
  }

  const nowMs = Date.now();
  const now = new Date(nowMs);
  if (isFormExpired(form.expiresAt, now)) {
    return { alreadySubmitted: false, expired: true };
  }

  const needsIpCheck =
    form.responsePolicy === "ONE_PER_IP" || form.rateLimitPerHour > 0;
  const ipHash = needsIpCheck ? hashClientIp(getClientIp(await headers())) : null;

  let networkUnverified = false;
  if (form.responsePolicy === "ONE_PER_IP") {
    if (ipHash) {
      const existingByIp = await prisma.formSubmission.findFirst({
        where: { formId: form.id, ipHash },
        select: { id: true },
      });
      if (existingByIp) {
        return { alreadySubmitted: true, reason: "ip" };
      }
    } else {
      networkUnverified = true;
    }
  }

  const cookieStore = await cookies();
  const isRestrictedPolicy =
    form.responsePolicy === "ONE_PER_BROWSER" || form.responsePolicy === "ONE_PER_IP";

  if (isRestrictedPolicy) {
    const browserToken = readSignedBrowserToken(cookieStore);
    const browserTokenHash = browserToken ? hashSubmissionKey(browserToken) : null;

    if (browserTokenHash) {
      const existingByBrowser = await prisma.formSubmission.findFirst({
        where: {
          formId: form.id,
          browserTokenHash,
        },
        select: { id: true },
      });

      if (existingByBrowser) {
        return { alreadySubmitted: true, reason: "browser" };
      }
    }
  }

  if (networkUnverified) {
    return { alreadySubmitted: false, networkUnverified: true };
  }

  if (form.responsePolicy !== "ONE_PER_IP" && form.rateLimitPerHour > 0) {
    if (ipHash) {
      const windowStart = new Date(nowMs - ONE_HOUR_MS);
      const recentSubmissions = await prisma.formSubmission.findMany({
        where: {
          formId: form.id,
          ipHash,
          createdAt: { gte: windowStart },
        },
        orderBy: { createdAt: "asc" },
        take: form.rateLimitPerHour,
        select: { createdAt: true },
      });

      if (recentSubmissions.length >= form.rateLimitPerHour) {
        const oldestMs = recentSubmissions[0]!.createdAt.getTime();
        return {
          alreadySubmitted: false,
          rateLimited: true,
          retryAfterSeconds: computeRetryAfterSeconds(oldestMs, ONE_HOUR_MS, nowMs),
        };
      }
    } else {
      const fallbackTimestamps = readSignedRateLimitTimestamps(
        cookieStore,
        form.id,
        nowMs,
      );
      if (fallbackTimestamps.length >= form.rateLimitPerHour) {
        const oldestMs = Math.min(...fallbackTimestamps);
        return {
          alreadySubmitted: false,
          rateLimited: true,
          retryAfterSeconds: computeRetryAfterSeconds(oldestMs, ONE_HOUR_MS, nowMs),
        };
      }
    }
  }

  return { alreadySubmitted: false };
};

export const submitForm = async (
  shareURL: string,
  content: string,
  submissionKey: string,
): Promise<SubmitFormResult> => {
  try {
    validateShareURL(shareURL);
  } catch (error) {
    return {
      status: "error",
      duplicate: false,
      message: error instanceof Error ? error.message : "Invalid form link",
    };
  }

  if (
    typeof submissionKey !== "string" ||
    submissionKey.length < 16 ||
    submissionKey.length > 200
  ) {
    return {
      status: "error",
      duplicate: false,
      message: "Invalid submission key",
    };
  }

  const form = await prisma.form.findFirst({
    where: { shareURL, published: true },
    select: {
      id: true,
      content: true,
      publishedContent: true,
      responsePolicy: true,
      rateLimitPerHour: true,
      expiresAt: true,
    },
  });

  if (!form) {
    return {
      status: "error",
      duplicate: false,
      message: "Form not found",
    };
  }

  const nowMs = Date.now();
  const now = new Date(nowMs);
  if (isFormExpired(form.expiresAt, now)) {
    return { status: "expired", duplicate: false };
  }

  const activeFormContent = form.publishedContent ?? form.content;
  let validatedContent: string;
  try {
    validatedContent = validateSubmission(activeFormContent, content);
  } catch (error) {
    return {
      status: "error",
      duplicate: false,
      message:
        error instanceof Error ? error.message : "Invalid submission data.",
    };
  }

  const submissionKeyHash = hashSubmissionKey(submissionKey);
  const requestHeaders = await headers();
  const clientIp = getClientIp(requestHeaders);
  const ipHash = hashClientIp(clientIp);

  if (form.responsePolicy === "ONE_PER_IP" && !ipHash) {
    return { status: "network_unverified", duplicate: false };
  }

  const existingSubmission = await prisma.formSubmission.findFirst({
    where: { formId: form.id, submissionKeyHash },
    select: { id: true },
  });
  if (existingSubmission) {
    return {
      status: "duplicate",
      duplicate: true,
      reason: form.responsePolicy === "ONE_PER_IP" ? "ip" : "browser",
    };
  }

  const isRestrictedPolicy =
    form.responsePolicy === "ONE_PER_BROWSER" || form.responsePolicy === "ONE_PER_IP";
  const cookieStore = await cookies();
  const existingBrowserToken = isRestrictedPolicy
    ? readSignedBrowserToken(cookieStore)
    : null;
  const existingBrowserTokenHash = existingBrowserToken
    ? hashSubmissionKey(existingBrowserToken)
    : null;

  // Fast pre-checks before invoking external IP geolocation lookup so blocked
  // or rate-limited requests fail immediately without network latency.
  if (form.responsePolicy === "ONE_PER_IP" && ipHash) {
    const existingByIp = await prisma.formSubmission.findFirst({
      where: { formId: form.id, ipHash },
      select: { id: true },
    });
    if (existingByIp) {
      return { status: "duplicate", duplicate: true, reason: "ip" };
    }
  }

  if (isRestrictedPolicy && existingBrowserTokenHash) {
    const existingByBrowser = await prisma.formSubmission.findFirst({
      where: { formId: form.id, browserTokenHash: existingBrowserTokenHash },
      select: { id: true },
    });
    if (existingByBrowser) {
      return { status: "duplicate", duplicate: true, reason: "browser" };
    }
  }

  const fallbackRateTimestamps =
    !ipHash && form.responsePolicy !== "ONE_PER_IP" && form.rateLimitPerHour > 0
      ? readSignedRateLimitTimestamps(cookieStore, form.id, nowMs)
      : null;

  if (fallbackRateTimestamps && fallbackRateTimestamps.length >= form.rateLimitPerHour) {
    const retryAfterSeconds = computeRetryAfterSeconds(
      Math.min(...fallbackRateTimestamps),
      ONE_HOUR_MS,
      nowMs,
    );
    return {
      status: "rate_limited",
      duplicate: false,
      retryAfterSeconds,
      message: formatRetryAfterMessage(retryAfterSeconds),
    };
  }

  if (ipHash && form.responsePolicy !== "ONE_PER_IP" && form.rateLimitPerHour > 0) {
    const windowStart = new Date(nowMs - ONE_HOUR_MS);
    const recentSubmissions = await prisma.formSubmission.findMany({
      where: {
        formId: form.id,
        ipHash,
        createdAt: { gte: windowStart },
      },
      orderBy: { createdAt: "asc" },
      take: form.rateLimitPerHour,
      select: { createdAt: true },
    });
    if (recentSubmissions.length >= form.rateLimitPerHour) {
      const retryAfterSeconds = computeRetryAfterSeconds(
        recentSubmissions[0]!.createdAt.getTime(),
        ONE_HOUR_MS,
        nowMs,
      );
      return {
        status: "rate_limited",
        duplicate: false,
        retryAfterSeconds,
        message: formatRetryAfterMessage(retryAfterSeconds),
      };
    }
  }

  const browserTokenHash = isRestrictedPolicy
    ? hashSubmissionKey(readOrCreateBrowserToken(cookieStore))
    : null;

  // Perform optional geo lookup outside the DB transaction so external HTTP
  // timeouts never hold a PostgreSQL advisory lock.
  const locationLabel = await getClientLocationLabel(requestHeaders, clientIp);

  try {
    const result = await prisma.$transaction(async (tx): Promise<SubmitFormResult> => {
      const currentForm = await tx.form.findFirst({
        where: { id: form.id, published: true },
        select: {
          id: true,
          expiresAt: true,
          responsePolicy: true,
          rateLimitPerHour: true,
        },
      });

      if (!currentForm) {
        return {
          status: "error",
          duplicate: false,
          message: "Form is no longer accepting responses.",
        };
      }

      const txNowMs = Date.now();
      if (isFormExpired(currentForm.expiresAt, new Date(txNowMs))) {
        return { status: "expired", duplicate: false };
      }

      // Serialize concurrent submissions from the same IP so strict IP limits
      // and hourly rate limits cannot be bypassed by parallel requests.
      if (
        ipHash &&
        (currentForm.responsePolicy === "ONE_PER_IP" ||
          currentForm.rateLimitPerHour > 0)
      ) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${currentForm.id}::int4, hashtext(${ipHash}))`;
      }

      if (currentForm.responsePolicy === "ONE_PER_IP") {
        if (!ipHash) {
          return { status: "network_unverified", duplicate: false };
        }

        const existingByIp = await tx.formSubmission.findFirst({
          where: { formId: currentForm.id, ipHash },
          select: { id: true },
        });
        if (existingByIp) {
          return { status: "duplicate", duplicate: true, reason: "ip" };
        }

        if (browserTokenHash) {
          const existingByBrowser = await tx.formSubmission.findFirst({
            where: { formId: currentForm.id, browserTokenHash },
            select: { id: true },
          });
          if (existingByBrowser) {
            return { status: "duplicate", duplicate: true, reason: "browser" };
          }
        }
      } else {
        if (currentForm.responsePolicy === "ONE_PER_BROWSER" && browserTokenHash) {
          const existingByBrowser = await tx.formSubmission.findFirst({
            where: { formId: currentForm.id, browserTokenHash },
            select: { id: true },
          });
          if (existingByBrowser) {
            return { status: "duplicate", duplicate: true, reason: "browser" };
          }
        }

        if (ipHash && currentForm.rateLimitPerHour > 0) {
          const windowStart = new Date(txNowMs - ONE_HOUR_MS);
          const recentSubmissions = await tx.formSubmission.findMany({
            where: {
              formId: currentForm.id,
              ipHash,
              createdAt: { gte: windowStart },
            },
            orderBy: { createdAt: "asc" },
            take: currentForm.rateLimitPerHour,
            select: { createdAt: true },
          });

          if (recentSubmissions.length >= currentForm.rateLimitPerHour) {
            const retryAfterSeconds = computeRetryAfterSeconds(
              recentSubmissions[0]!.createdAt.getTime(),
              ONE_HOUR_MS,
              txNowMs,
            );
            return {
              status: "rate_limited",
              duplicate: false,
              retryAfterSeconds,
              message: formatRetryAfterMessage(retryAfterSeconds),
            };
          }
        }
      }

      const submission = await tx.formSubmission.create({
        data: {
          formId: currentForm.id,
          content: validatedContent,
          submissionKeyHash,
          browserTokenHash,
          ipHash,
          locationLabel,
        },
        select: { id: true },
      });

      await tx.form.update({
        where: { id: currentForm.id },
        data: { submissions: { increment: 1 } },
      });

      return {
        status: "submitted",
        duplicate: false,
        submissionId: submission.id,
      };
    });

    if (result.status === "submitted") {
      if (fallbackRateTimestamps) {
        writeSignedRateLimitTimestamps(cookieStore, form.id, [
          ...fallbackRateTimestamps,
          nowMs,
        ]);
      }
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
          return { status: "duplicate", duplicate: true, reason: "browser" };
        }
      }

      return {
        status: "duplicate",
        duplicate: true,
        reason: form.responsePolicy === "ONE_PER_IP" ? "ip" : "browser",
      };
    }

    throw error;
  }
};
