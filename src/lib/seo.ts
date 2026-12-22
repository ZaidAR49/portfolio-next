export const SITE_URL = (
  process.env.NEXT_PUBLIC_DOMAIN || "https://zaid-alradaideh.vercel.app"
).replace(/\/+$/, "");

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function truncateDescription(text: string | null | undefined, max = 160): string {
  if (!text) return "";
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= max) return cleaned;
  return `${cleaned.slice(0, max - 1).trimEnd()}…`;
}
