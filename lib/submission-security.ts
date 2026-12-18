import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export {
  RESPONSE_POLICIES,
  type FormResponsePolicy,
} from "./response-policies.ts";

export const ONE_HOUR_MS = 60 * 60 * 1000;

/** Canonicalizes a valid IPv6 string to RFC 5952 lowercase compressed form. */
function canonicalizeIpv6(ip: string): string {
  const lower = ip.toLowerCase();

  // Convert embedded IPv4 tail (e.g. "64:ff9b::203.0.113.9") into two 16-bit hextets.
  const lastColon = lower.lastIndexOf(":");
  let working = lower;
  if (lastColon !== -1 && lower.slice(lastColon + 1).includes(".")) {
    const ipv4Part = lower.slice(lastColon + 1);
    const octets = ipv4Part.split(".").map(Number);
    if (octets.length === 4 && octets.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
      const high = ((octets[0]! << 8) | octets[1]!).toString(16);
      const low = ((octets[2]! << 8) | octets[3]!).toString(16);
      working = `${lower.slice(0, lastColon + 1)}${high}:${low}`;
    }
  }

  const doubleColonIndex = working.indexOf("::");
  let hextets: string[];
  if (doubleColonIndex !== -1) {
    const leftRaw = working.slice(0, doubleColonIndex);
    const rightRaw = working.slice(doubleColonIndex + 2);
    const left = leftRaw ? leftRaw.split(":") : [];
    const right = rightRaw ? rightRaw.split(":") : [];
    const missing = 8 - (left.length + right.length);
    if (missing < 0) return lower;
    hextets = [...left, ...Array<string>(missing).fill("0"), ...right];
  } else {
    hextets = working.split(":");
  }

  if (hextets.length !== 8) return lower;

  const stripped = hextets.map((part) => parseInt(part || "0", 16).toString(16));

  // Find longest run of >= 2 zero hextets (earliest wins on ties).
  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  let curLen = 0;

  for (let i = 0; i < stripped.length; i += 1) {
    if (stripped[i] === "0") {
      if (curStart === -1) {
        curStart = i;
        curLen = 1;
      } else {
        curLen += 1;
      }
      if (curLen > bestLen) {
        bestStart = curStart;
        bestLen = curLen;
      }
    } else {
      curStart = -1;
      curLen = 0;
    }
  }

  if (bestLen < 2) {
    return stripped.join(":");
  }

  const before = stripped.slice(0, bestStart).join(":");
  const after = stripped.slice(bestStart + bestLen).join(":");
  return `${before}::${after}`;
}

/**
 * Normalizes a raw IP candidate (stripping brackets, ports, IPv4-mapped
 * IPv6 prefixes, and canonicalizing IPv6 per RFC 5952) and returns null if it
 * is not a valid IPv4 or IPv6 address.
 */
export function normalizeIp(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;

  let candidate = raw.trim();
  if (!candidate) return null;

  // Strip surrounding quotes (common in RFC 7239 Forwarded headers).
  if (candidate.startsWith('"') && candidate.endsWith('"') && candidate.length >= 2) {
    candidate = candidate.slice(1, -1).trim();
  }

  // Handle bracketed IPv6 with optional port, e.g. "[::1]:3000" or "[::1]".
  if (candidate.startsWith("[")) {
    const endBracket = candidate.indexOf("]");
    if (endBracket === -1) return null;
    candidate = candidate.slice(1, endBracket);
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(candidate)) {
    // Handle IPv4 with port, e.g. "203.0.113.5:443".
    candidate = candidate.slice(0, candidate.lastIndexOf(":"));
  }

  candidate = candidate.toLowerCase();

  if (candidate.startsWith("::ffff:") && candidate.includes(".")) {
    candidate = candidate.slice("::ffff:".length);
  }

  const ipVersion = isIP(candidate);
  if (!ipVersion) return null;

  return ipVersion === 6 ? canonicalizeIpv6(candidate) : candidate;
}

function firstValidIpFromList(headerValue: string | null): string | null {
  if (!headerValue) return null;

  for (const part of headerValue.split(",")) {
    const valid = normalizeIp(part);
    if (valid) return valid;
  }

  return null;
}

function pickLastPublicOrValidIp(candidates: Array<string | null>): string | null {
  const validIps: string[] = [];
  for (const candidate of candidates) {
    const valid = normalizeIp(candidate);
    if (valid) validIps.push(valid);
  }

  for (let i = validIps.length - 1; i >= 0; i -= 1) {
    if (isPublicIp(validIps[i]!)) return validIps[i]!;
  }

  return validIps[validIps.length - 1] ?? null;
}

function lastPublicOrValidIpFromList(headerValue: string | null): string | null {
  if (!headerValue) return null;
  return pickLastPublicOrValidIp(headerValue.split(","));
}

/** Extracts the client IP from an RFC 7239 `Forwarded` header (`for=...`). */
function parseForwardedHeader(headerValue: string | null): string | null {
  if (!headerValue) return null;

  const candidates: string[] = [];
  for (const entry of headerValue.split(",")) {
    for (const param of entry.split(";")) {
      const trimmed = param.trim();
      const eqIndex = trimmed.indexOf("=");
      if (eqIndex === -1) continue;
      const key = trimmed.slice(0, eqIndex).trim().toLowerCase();
      if (key === "for") {
        candidates.push(trimmed.slice(eqIndex + 1).trim());
      }
    }
  }

  return pickLastPublicOrValidIp(candidates);
}

/**
 * Resolves the client IP from trusted platform headers first, then proxy
 * headers unless TRUST_PROXY_IP_HEADERS=false. In local development without
 * proxy headers, falls back to 127.0.0.1 so IP-based policies can be tested.
 */
export function getClientIp(
  requestHeaders: Pick<Headers, "get">,
  options?: { trustProxyHeaders?: boolean; nodeEnv?: string },
): string | null {
  const platformIp =
    firstValidIpFromList(requestHeaders.get("x-vercel-forwarded-for")) ??
    normalizeIp(requestHeaders.get("cf-connecting-ip"));

  if (platformIp) return platformIp;

  const trustProxyHeaders =
    options?.trustProxyHeaders ?? process.env.TRUST_PROXY_IP_HEADERS !== "false";

  if (trustProxyHeaders) {
    const proxyIp =
      normalizeIp(requestHeaders.get("true-client-ip")) ??
      normalizeIp(requestHeaders.get("x-real-ip")) ??
      lastPublicOrValidIpFromList(requestHeaders.get("x-forwarded-for")) ??
      firstValidIpFromList(requestHeaders.get("x-client-ip")) ??
      parseForwardedHeader(requestHeaders.get("forwarded"));

    if (proxyIp) return proxyIp;
  }

  const nodeEnv = options?.nodeEnv ?? process.env.NODE_ENV;
  return nodeEnv === "development" ? "127.0.0.1" : null;
}

/** Computes a keyed HMAC-SHA256 digest of a normalized IP address. */
export function hashIpAddress(ip: string, secret: string): string {
  return createHmac("sha256", secret).update(`formora-ip:${ip}`).digest("hex");
}

/** Returns true only for globally routable IPv4/IPv6 addresses. */
export function isPublicIp(ip: string): boolean {
  const normalized = normalizeIp(ip);
  if (!normalized) return false;

  if (normalized.includes(".")) {
    const [first, second] = normalized.split(".").map(Number);
    return !(
      first === 0 ||
      first === 10 ||
      first === 127 ||
      (first === 100 && second >= 64 && second <= 127) ||
      (first === 169 && second === 254) ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && second === 168) ||
      first >= 224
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
    normalized.startsWith("feb") ||
    normalized.startsWith("ff")
  );
}

/** Computes whole seconds remaining until the oldest submission in the window expires. */
export function computeRetryAfterSeconds(
  oldestTimestampMs: number,
  windowMs: number = ONE_HOUR_MS,
  nowMs: number = Date.now(),
): number {
  if (!Number.isFinite(oldestTimestampMs) || !Number.isFinite(nowMs)) {
    return Math.max(1, Math.ceil(windowMs / 1000));
  }
  const remainingMs = oldestTimestampMs + windowMs - nowMs;
  return Math.max(1, Math.ceil(remainingMs / 1000));
}

/** Formats a user-facing wait message from a retry-after duration in seconds. */
export function formatRetryAfterMessage(retryAfterSeconds: number): string {
  if (!Number.isFinite(retryAfterSeconds) || retryAfterSeconds <= 60) {
    return "This form has reached its hourly response limit for your network. Please try again in about a minute.";
  }

  const minutes = Math.ceil(retryAfterSeconds / 60);
  return `This form has reached its hourly response limit for your network. Please try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}

/** Returns true when headers indicate a router/link prefetch rather than a real visit. */
export function isPrefetchRequest(requestHeaders: Pick<Headers, "get">): boolean {
  const nextPrefetch = requestHeaders.get("next-router-prefetch")?.trim();
  if (nextPrefetch === "1") return true;

  const purpose = requestHeaders.get("purpose")?.toLowerCase();
  if (purpose === "prefetch") return true;

  const secPurpose = requestHeaders.get("sec-purpose")?.toLowerCase();
  return Boolean(secPurpose && secPurpose.includes("prefetch"));
}
