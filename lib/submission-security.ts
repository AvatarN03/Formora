import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export {
  RESPONSE_POLICIES,
  type FormResponsePolicy,
} from "./response-policies.ts";

/**
 * Normalizes a raw IP candidate (stripping brackets, ports, and IPv4-mapped
 * IPv6 prefixes) and returns null if it is not a valid IPv4 or IPv6 address.
 */
export function normalizeIp(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;

  let candidate = raw.trim();
  if (!candidate) return null;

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

  return isIP(candidate) ? candidate : null;
}

function firstValidIpFromList(headerValue: string | null): string | null {
  if (!headerValue) return null;

  for (const part of headerValue.split(",")) {
    const valid = normalizeIp(part);
    if (valid) return valid;
  }

  return null;
}

function lastPublicOrValidIpFromList(headerValue: string | null): string | null {
  if (!headerValue) return null;

  const validIps: string[] = [];
  for (const part of headerValue.split(",")) {
    const valid = normalizeIp(part);
    if (valid) validIps.push(valid);
  }

  for (let i = validIps.length - 1; i >= 0; i -= 1) {
    if (isPublicIp(validIps[i])) return validIps[i];
  }

  return validIps[validIps.length - 1] ?? null;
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
      normalizeIp(requestHeaders.get("x-real-ip")) ??
      lastPublicOrValidIpFromList(requestHeaders.get("x-forwarded-for"));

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

/** Returns true when headers indicate a router/link prefetch rather than a real visit. */
export function isPrefetchRequest(requestHeaders: Pick<Headers, "get">): boolean {
  const nextPrefetch = requestHeaders.get("next-router-prefetch")?.trim();
  if (nextPrefetch === "1") return true;

  const purpose = requestHeaders.get("purpose")?.toLowerCase();
  if (purpose === "prefetch") return true;

  const secPurpose = requestHeaders.get("sec-purpose")?.toLowerCase();
  return Boolean(secPurpose && secPurpose.includes("prefetch"));
}
