import { env } from "cloudflare:workers";
import * as api from "../../../lib/server/api.ts";
import {
  failure,
  NO_KEY,
  programWriter,
  type Writer,
} from "../../../lib/server/http.ts";
import type { Author } from "../../../lib/server/author.ts";
import type { RequestHandler } from "./$types";

const READ = { search: api.search, open: api.open };
const WRITE = {
  next: api.next,
  publish: api.publish,
  review: api.review,
  undo: api.undo,
};

export const GET: RequestHandler = async ({ params, url }) => {
  if (params.action in WRITE)
    return Response.json(
      { error: `Use POST for ${params.action}.` },
      { status: 405 },
    );
  if (!Object.hasOwn(READ, params.action))
    return Response.json({ error: "No such action." }, { status: 404 });
  try {
    return Response.json(
      await READ[params.action as keyof typeof READ](
        env.DB,
        Object.fromEntries(url.searchParams),
      ),
    );
  } catch (e) {
    return failure(e);
  }
};

export const POST: RequestHandler = async ({ params, request }) => {
  const actions = { ...READ, ...WRITE };
  if (!Object.hasOwn(actions, params.action))
    return Response.json({ error: "No such action." }, { status: 404 });
  const writes = Object.hasOwn(WRITE, params.action);
  let writer: Writer | null = null;
  try {
    if (writes) writer = await programWriter(request);
  } catch (e) {
    return failure(e);
  }
  if (writes && !writer)
    return Response.json({ error: NO_KEY }, { status: 401 });
  // Requiring JSON stops other web pages from posting here without a preflight.
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json(
      { error: "Send JSON with Content-Type: application/json." },
      { status: 415 },
    );
  }
  if (Number(request.headers.get("content-length")) > 2_000_000)
    return Response.json({ error: "Send at most 2 MB." }, { status: 413 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "The body is not valid JSON." },
      { status: 400 },
    );
  }
  if (!body || typeof body !== "object" || Array.isArray(body))
    return Response.json({ error: "Send a JSON object." }, { status: 400 });
  try {
    const act = actions[params.action as keyof typeof actions] as (
      db: D1Database,
      input: Record<string, unknown>,
      author?: Author,
    ) => Promise<unknown>;
    return Response.json(
      await act(env.DB, body as Record<string, unknown>, writer?.author),
    );
  } catch (e) {
    return failure(e);
  }
};
