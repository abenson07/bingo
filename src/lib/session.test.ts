import { describe, expect, it } from "vitest";

import {
  createHostToken,
  createSessionSlug,
  isValidCallNumber,
  normalizeDisplayName,
} from "@/lib/session";

describe("session utilities", () => {
  it("creates uppercase slug with expected length", () => {
    const slug = createSessionSlug(6);
    expect(slug).toMatch(/^[A-Z2-9]{6}$/);
  });

  it("creates host tokens", () => {
    const token = createHostToken();
    expect(token).toMatch(/^[a-f0-9]{48}$/);
  });

  it("normalizes display names", () => {
    expect(normalizeDisplayName("   Jane    Doe   ")).toBe("Jane Doe");
  });

  it("validates call numbers for 1-75 integer range", () => {
    expect(isValidCallNumber(1)).toBe(true);
    expect(isValidCallNumber(75)).toBe(true);
    expect(isValidCallNumber(0)).toBe(false);
    expect(isValidCallNumber(76)).toBe(false);
    expect(isValidCallNumber(12.5)).toBe(false);
  });
});
