import { randomBytes } from "node:crypto";

const SLUG_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function createSessionSlug(length = 6): string {
  const bytes = randomBytes(length);
  let slug = "";
  for (let i = 0; i < length; i += 1) {
    slug += SLUG_CHARS[bytes[i] % SLUG_CHARS.length];
  }
  return slug;
}

export function createHostToken(): string {
  return randomBytes(24).toString("hex");
}

export function normalizeDisplayName(name: string): string {
  return name.trim().replace(/\s+/g, " ").slice(0, 32);
}

export function isValidCallNumber(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= 75;
}
