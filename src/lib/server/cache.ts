// Keeps finished answers at Cloudflare's edge, so that popular pages don't reach the database.
// Only for visitors who are not signed in and send no key: their pages are the same for everybody.
import { dev } from "$app/env";
import { costOf } from "./cost.ts";
import { env, waitUntil } from "cloudflare:workers";
import type { RequestEvent } from "@sveltejs/kit";

/** Seconds an answer is fresh, and seconds it is still given while a new one is made. Other paths are never kept. */
const KEEP: [RegExp, number, number][] = [
  [
    /^\/$|^\/(people|sources|map|sitemap\.xml)$|^\/place\/|^\/api\/(map|recent)$/,
    600,
    21_600,
  ],
  // Crawlers walk the record pages, so these are kept longer.
  [/^\/(p|d)\//, 3600, 0],
  [/^\/search$|^\/run\/|^\/api\/(search|open)$/, 300, 0],
];

// When someone was last hidden or removed. It is part of the key, so old answers that may still name them
// are out of use after half a minute at the latest.
let removed: { value: number; checked: number } | undefined;
async function lastRemoval(): Promise<number> {
  if (!removed || Date.now() - removed.checked > 30_000) {
    const checked = Date.now();
    const row = await env.DB.prepare(
      `SELECT at FROM snapshots WHERE name = 'removed' AND part = 0`,
    ).first<{ at: number }>();
    removed = { value: row?.at ?? 0, checked };
  }
  return removed.value;
}

/** When this Worker last began to renew an answer. */
const begun = new Map<string, number>();

export async function kept(
  event: RequestEvent,
  make: () => Response | Promise<Response>,
): Promise<Response> {
  const { request } = event;
  const [, seconds, stale] =
    KEEP.find(([path]) => path.test(event.url.pathname)) ?? [];
  if (dev) return costOf(event.url.pathname + event.url.search, make);
  if (
    !seconds ||
    stale === undefined ||
    request.method !== "GET" ||
    request.headers.has("authorization") ||
    /session/i.test(request.headers.get("cookie") ?? "")
  )
    return make();

  const cache = (globalThis as unknown as { caches: { default: Cache } }).caches
    .default;
  const key = new URL(request.url);
  for (const name of [...key.searchParams.keys()])
    if (/^(utm_.*|fbclid|gclid|ref)$/.test(name)) key.searchParams.delete(name);
  key.searchParams.sort();
  key.searchParams.set("removed-at", String(await lastRemoval()));

  const found = await cache.match(key.href);
  const keep = async (answer: Response) => {
    if (answer.status !== 200 || answer.headers.has("set-cookie")) return;
    const copy = new Response(answer.body, answer);
    copy.headers.set("cache-control", `public, max-age=${seconds + stale}`);
    copy.headers.set("x-made", String(Date.now()));
    copy.headers.delete("vary");
    await cache.put(key.href, copy);
  };
  if (found) {
    const old =
      Date.now() - Number(found.headers.get("x-made")) > seconds * 1000;
    if (old && Date.now() - (begun.get(key.href) ?? 0) > 60_000) {
      if (begun.size > 200) begun.clear();
      begun.set(key.href, Date.now());
      waitUntil(
        (async () => keep(await make()))().catch((e) => console.error(e)),
      );
    }
    return forVisitor(found, old ? "old" : "hit", request);
  }
  const answer = await make();
  if (answer.status !== 200 || answer.headers.has("set-cookie")) return answer;
  waitUntil(keep(answer.clone()));
  return forVisitor(answer, "miss", request);
}

/** Browsers ask again each time, so that nobody sees the signed-out page after signing in. */
function forVisitor(
  answer: Response,
  state: string,
  request: Request,
): Response {
  const headers = new Headers(answer.headers);
  headers.set("cache-control", "private, no-cache");
  headers.set("x-kept", state);
  headers.delete("x-made");
  const etag = headers.get("etag");
  if (etag && request.headers.get("if-none-match") === etag)
    return new Response(null, { status: 304, headers });
  return new Response(answer.body, { status: answer.status, headers });
}
