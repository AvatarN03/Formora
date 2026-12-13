import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  getClientIp,
  hashIpAddress,
  isPrefetchRequest,
  isPublicIp,
  normalizeIp,
} from "../lib/submission-security.ts";

function makeHeaders(values: Record<string, string>) {
  const map = new Map(
    Object.entries(values).map(([key, value]) => [key.toLowerCase(), value]),
  );
  return {
    get(name: string) {
      return map.get(name.toLowerCase()) ?? null;
    },
  };
}

describe("normalizeIp", () => {
  it("normalizes IPv4, IPv4:port, bracketed IPv6, and IPv4-mapped IPv6", () => {
    assert.equal(normalizeIp("203.0.113.9"), "203.0.113.9");
    assert.equal(normalizeIp("203.0.113.9:51234"), "203.0.113.9");
    assert.equal(normalizeIp("[::1]:3000"), "::1");
    assert.equal(normalizeIp("::ffff:203.0.113.9"), "203.0.113.9");
    assert.equal(normalizeIp("2001:DB8::1"), "2001:db8::1");
  });

  it("rejects malformed or spoofed non-IP strings", () => {
    assert.equal(normalizeIp(""), null);
    assert.equal(normalizeIp("unknown"), null);
    assert.equal(normalizeIp("999.999.999.999"), null);
    assert.equal(normalizeIp("1.2.3.4; evil"), null);
  });
});

describe("getClientIp", () => {
  it("prefers platform-verified headers over proxy headers", () => {
    const headers = makeHeaders({
      "x-vercel-forwarded-for": "198.51.100.10, 10.0.0.1",
      "x-real-ip": "203.0.113.5",
      "x-forwarded-for": "203.0.113.6",
    });

    assert.equal(
      getClientIp(headers, { trustProxyHeaders: true, nodeEnv: "production" }),
      "198.51.100.10",
    );
  });

  it("ignores x-real-ip and x-forwarded-for when proxy trust is disabled", () => {
    const headers = makeHeaders({
      "x-real-ip": "203.0.113.5",
      "x-forwarded-for": "203.0.113.6",
    });

    assert.equal(
      getClientIp(headers, { trustProxyHeaders: false, nodeEnv: "production" }),
      null,
    );
  });

  it("skips invalid entries in x-forwarded-for and falls back in development", () => {
    const invalidForwarded = makeHeaders({
      "x-forwarded-for": "spoofed-text, 198.51.100.42",
    });
    assert.equal(
      getClientIp(invalidForwarded, { trustProxyHeaders: true, nodeEnv: "production" }),
      "198.51.100.42",
    );

    const spoofedPrepend = makeHeaders({
      "x-forwarded-for": "203.0.113.1, 198.51.100.42, 10.0.0.1",
    });
    assert.equal(
      getClientIp(spoofedPrepend, { trustProxyHeaders: true, nodeEnv: "production" }),
      "198.51.100.42",
    );

    const empty = makeHeaders({});
    assert.equal(
      getClientIp(empty, { trustProxyHeaders: true, nodeEnv: "development" }),
      "127.0.0.1",
    );
    assert.equal(
      getClientIp(empty, { trustProxyHeaders: true, nodeEnv: "production" }),
      null,
    );
  });
});

describe("hashIpAddress & isPublicIp", () => {
  it("hashes normalized IPv4 and IPv4-mapped IPv6 identically", () => {
    const v4 = normalizeIp("203.0.113.9")!;
    const mapped = normalizeIp("::ffff:203.0.113.9")!;
    assert.equal(hashIpAddress(v4, "secret"), hashIpAddress(mapped, "secret"));
    assert.notEqual(hashIpAddress(v4, "secret"), hashIpAddress("203.0.113.10", "secret"));
  });

  it("classifies private, multicast, and public IPs accurately", () => {
    assert.equal(isPublicIp("127.0.0.1"), false);
    assert.equal(isPublicIp("10.0.0.1"), false);
    assert.equal(isPublicIp("192.168.1.1"), false);
    assert.equal(isPublicIp("100.64.0.1"), false);
    assert.equal(isPublicIp("224.0.0.1"), false);
    assert.equal(isPublicIp("::1"), false);
    assert.equal(isPublicIp("ff02::1"), false);
    assert.equal(isPublicIp("203.0.113.9"), true);
    assert.equal(isPublicIp("2606:4700:4700::1111"), true);
  });
});

describe("isPrefetchRequest", () => {
  it("detects Next.js router and browser prefetch headers", () => {
    assert.equal(isPrefetchRequest(makeHeaders({ "next-router-prefetch": "1" })), true);
    assert.equal(isPrefetchRequest(makeHeaders({ purpose: "prefetch" })), true);
    assert.equal(isPrefetchRequest(makeHeaders({ "sec-purpose": "prefetch;prerender" })), true);
    assert.equal(isPrefetchRequest(makeHeaders({})), false);
  });
});
