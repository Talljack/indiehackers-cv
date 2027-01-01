import { describe, expect, it, beforeEach } from "vitest";
import {
  amountToUsd,
  isSafePublicUrl,
  isValidPublicHandle,
  safeDecodeParam,
} from "@/lib/auth-guard";
import { SKU_CATALOG } from "@/lib/billing";
import {
  createUnsubscribeToken,
  verifyUnsubscribeToken,
} from "@/lib/email";
import {
  _resetMemoryRateLimitsForTest,
  consumeRateLimit,
} from "@/lib/rate-limit";

describe("auth-guard: SSRF URL safety", () => {
  it("allows public HTTPS and HTTP URLs", () => {
    expect(isSafePublicUrl("https://indiehackers.cv/levelsio")?.hostname).toBe(
      "indiehackers.cv"
    );
    expect(isSafePublicUrl("https://talljack.me")?.protocol).toBe("https:");
  });

  it("blocks localhost, loopback, cloud metadata, RFC1918, and IPv4-mapped IPv6", () => {
    const blocked = [
      "http://localhost:3000/api",
      "http://127.0.0.1/secret",
      "http://0.0.0.0/",
      "http://169.254.169.254/latest/meta-data/",
      "http://10.0.0.1/internal",
      "http://192.168.1.1/",
      "http://172.16.0.5/",
      "http://100.64.0.1/",
      "http://[::1]/",
      "http://[::ffff:127.0.0.1]/",
      "http://service.internal/",
      "javascript:alert(1)",
      "file:///etc/passwd",
    ];
    for (const url of blocked) {
      expect(isSafePublicUrl(url), `expected ${url} to be blocked`).toBeNull();
    }
  });
});

describe("auth-guard: public handle validation & safe URI decode", () => {
  it("accepts valid handles and rejects reserved/invalid ones", () => {
    expect(isValidPublicHandle("levelsio")).toBe(true);
    expect(isValidPublicHandle("talljack_01")).toBe(true);
    expect(isValidPublicHandle("admin")).toBe(false);
    expect(isValidPublicHandle("robots")).toBe(false);
    expect(isValidPublicHandle("wp-admin")).toBe(false);
    expect(isValidPublicHandle("a")).toBe(false);
    expect(isValidPublicHandle("x".repeat(35))).toBe(false);
    expect(isValidPublicHandle("../etc")).toBe(false);
  });

  it("safely decodes valid params without throwing on malformed percent sequences", () => {
    expect(safeDecodeParam("levelsio")).toBe("levelsio");
    expect(safeDecodeParam("hello%20world")).toBe("hello world");
    expect(safeDecodeParam("%")).toBe("%");
    expect(safeDecodeParam("%E0%A4%A")).toBe("%E0%A4%A");
  });
});

describe("auth-guard: multi-currency amountToUsd", () => {
  it("converts minor-unit USD, EUR, GBP, JPY, and CNY to USD accurately", () => {
    expect(amountToUsd(10000, "USD")).toBe(100);
    expect(amountToUsd(10000, "EUR")).toBeGreaterThan(100);
    expect(amountToUsd(10000, "GBP")).toBeGreaterThan(120);
    expect(amountToUsd(15000, "JPY")).toBeGreaterThan(80);
    expect(amountToUsd(15000, "JPY")).toBeLessThan(130);
    expect(amountToUsd(72000, "CNY")).toBeGreaterThan(90);
    expect(amountToUsd(72000, "CNY")).toBeLessThan(115);
  });
});

describe("billing: core SKU catalog integrity", () => {
  it("exposes only core Pro/Lifetime SKUs with positive amounts", () => {
    expect(Object.keys(SKU_CATALOG).sort()).toEqual([
      "lifetime",
      "monthly",
      "yearly",
    ]);
    for (const sku of Object.values(SKU_CATALOG)) {
      expect(sku.amountCents).toBeGreaterThan(0);
    }
  });
});

describe("email: unsubscribe HMAC tokens", () => {
  it("verifies valid tokens and rejects tampered emails or tokens", () => {
    const token = createUnsubscribeToken("Founder@Example.com");
    expect(verifyUnsubscribeToken("founder@example.com", token)).toBe(true);
    expect(verifyUnsubscribeToken("other@example.com", token)).toBe(false);
    expect(verifyUnsubscribeToken("founder@example.com", "0".repeat(32))).toBe(
      false
    );
  });
});

describe("rate-limit: consumeRateLimit fallback enforcement", () => {
  beforeEach(() => {
    _resetMemoryRateLimitsForTest();
  });

  it("allows requests up to limit and blocks subsequent ones in the same window", async () => {
    const first = await consumeRateLimit({
      scope: "test_scope",
      key: "ip-1",
      limit: 2,
      windowSeconds: 60,
    });
    const second = await consumeRateLimit({
      scope: "test_scope",
      key: "ip-1",
      limit: 2,
      windowSeconds: 60,
    });
    const third = await consumeRateLimit({
      scope: "test_scope",
      key: "ip-1",
      limit: 2,
      windowSeconds: 60,
    });

    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
  });
});
