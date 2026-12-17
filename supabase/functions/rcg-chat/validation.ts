// Pure helpers; not a deployed endpoint. Never log raw credentials.
const encoder = new TextEncoder();
export function issueCredential(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}
export async function credentialHash(token: string): Promise<string> {
  if (!/^[a-f0-9]{64}$/.test(token)) throw new Error("invalid_credential");
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(token));
  return "\\x" + Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}
export function messageBody(value: unknown): string {
  if (typeof value !== "string") throw new Error("invalid_message");
  const body = value.trim();
  if (!body || Array.from(body).length > 1000 || /\u0000/.test(body)) throw new Error("invalid_message");
  return body;
}
export function nickname(value: unknown): string {
  if (typeof value !== "string") throw new Error("invalid_nickname");
  const name = value.trim();
  if (!name || Array.from(name).length > 40 || /[\u0000-\u001f\u007f]/.test(name)) throw new Error("invalid_nickname");
  return name;
}
export function uuid(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) throw new Error("invalid_id");
  return value.toLowerCase();
}
export function pageSize(value: unknown): number {
  if (value === undefined) return 30;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 30) throw new Error("invalid_page_size");
  return value;
}
