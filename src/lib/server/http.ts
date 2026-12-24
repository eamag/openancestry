import { dev } from "$app/env";
import { env } from "cloudflare:workers";
import { timingSafeEqual } from "node:crypto";
import { ApiError, type Author } from "./author.ts";
import {
  authorOf,
  KEY_PREFIX,
  keyOwner,
  signedIn,
  type Person,
} from "./auth/index.ts";

/** Who may write: a person, or the project itself (author undefined). */
export type Writer = { author?: Author };

const isLocal = (request: Request) =>
  dev &&
  ["localhost", "127.0.0.1", "[::1]"].includes(new URL(request.url).hostname);

export function bearer(request: Request): string | undefined {
  return /^Bearer\s+(\S+)\s*$/i.exec(
    request.headers.get("authorization") ?? "",
  )?.[1];
}

export function isProjectToken(given: string): boolean {
  if (!env.OG_TOKEN) return false;
  const [a, b] = [given, env.OG_TOKEN].map((x) =>
    new TextEncoder().encode(x),
  ) as [Uint8Array, Uint8Array];
  return a.byteLength === b.byteLength && timingSafeEqual(a, b);
}

/** For programs: only the Authorization header counts, never a cookie. Null means nobody is named. */
export async function programWriter(request: Request): Promise<Writer | null> {
  const token = bearer(request);
  if (token) {
    if (isProjectToken(token)) return {};
    const found = token.startsWith(KEY_PREFIX)
      ? await keyOwner(token)
      : { error: "This key is not valid.", status: 401 };
    if ("error" in found) throw new ApiError(found.error, found.status);
    return { author: authorOf(found.person) };
  }
  return isLocal(request) && !request.headers.has("authorization") ? {} : null;
}

/** For forms on the website. On a development computer they also work without sign-in, as the project. */
export async function browserWriter(request: Request): Promise<Writer | null> {
  const person = await signedIn(request);
  if (person) return { author: authorOf(person) };
  return isLocal(request) ? {} : null;
}

export async function visitor(
  request: Request,
): Promise<{ canWrite: boolean; person: Person | null }> {
  const person = await signedIn(request);
  return { canWrite: !!person || isLocal(request), person };
}

export const NO_KEY =
  "Writing needs the header Authorization: Bearer <key>. The person you work for makes a key on /account.";

export function failure(e: unknown): Response {
  if (e instanceof ApiError)
    return Response.json({ error: e.message }, { status: e.status });
  // The message can hold record text, so only the kind of error is logged.
  console.error("request failed", e instanceof Error ? e.name : "error");
  return Response.json({ error: "The server failed." }, { status: 500 });
}
