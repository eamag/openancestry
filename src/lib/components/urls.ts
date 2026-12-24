// Addresses of screens. Safe to use in the browser.
import { dev } from "$app/env";
import { PUBLIC_URL } from "../config.ts";

const path = (address: string) =>
  address.split("/").map(encodeURIComponent).join("/");

export const personUrl = (mention: string) => `/p/${path(mention)}`;
export const documentUrl = (doc: string) => `/d/${encodeURIComponent(doc)}`;
export const pageUrl = (doc: string, page: number | string) =>
  `${documentUrl(doc)}/${page}`;
export const runUrl = (session: string) =>
  `/run/${encodeURIComponent(session)}`;

/** A page showing one entry. `ekey` is doc/page/entry, or a mention address. */
export function entryUrl(ekey: string): string {
  const [doc = "", page = "0", entry = ""] = ekey.split("/");
  return `${pageUrl(doc, page)}?entry=${encodeURIComponent(entry)}`;
}

/** Same rule as clean() in records.ts, which the browser can't import. */
const clean = (text: string) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}/]+/gu, " ")
    .trim();

export const placeId = (name: string, country?: string | null) =>
  `${(country || "xx").toLowerCase()}-${clean(name).replace(/[ /]/g, "-")}`;
export const placeUrl = (name: string, country?: string | null) =>
  `/place/${encodeURIComponent(placeId(name, country))}`;

/** Records can hold any text, so only web addresses become links. */
export const webUrl = (url: unknown): string | undefined =>
  typeof url === "string" && /^https?:\/\//i.test(url.trim())
    ? url.trim()
    : undefined;

export const agentPrompt = (task: string) =>
  `Read ${dev ? "http://127.0.0.1:5173" : PUBLIC_URL.replace(/^https:\/\//, "")}/agent.md and ${task}`;
