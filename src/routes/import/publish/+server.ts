import { env } from "cloudflare:workers";
import * as api from "#lib/server/api.ts";
import { browserWriter, failure } from "#lib/server/http.ts";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async ({ request }) => {
  let writer;
  try {
    writer = await browserWriter(request);
  } catch (e) {
    return failure(e);
  }
  if (!writer) {
    return Response.json(
      {
        error:
          "Sign in with Bluesky / AT Protocol first to publish directly, or download records.jsonl without an account.",
      },
      { status: 401 },
    );
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json(
      { error: "Send JSON with Content-Type: application/json." },
      { status: 415 },
    );
  }
  if (Number(request.headers.get("content-length")) > 1_000_000) {
    return Response.json({ error: "Batch exceeds 1 MB." }, { status: 413 });
  }
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > 1_000_000) {
    return Response.json({ error: "Batch exceeds 1 MB." }, { status: 413 });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json(
      { error: "The body is not valid JSON." },
      { status: 400 },
    );
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "Send a JSON object." }, { status: 400 });
  }
  const { session, records, consent } = body as Record<string, unknown>;
  if (consent !== true) {
    return Response.json(
      {
        error: "Confirm the licence and living-person rules before publishing.",
      },
      { status: 400 },
    );
  }
  try {
    return Response.json(
      await api.publish(env.DB, { session, records }, writer.author),
    );
  } catch (e) {
    return failure(e);
  }
};
