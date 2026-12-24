import { env } from "cloudflare:workers";
import { recent } from "../../../lib/server/api.ts";
import { failure } from "../../../lib/server/http.ts";

export const GET = async () => {
  try {
    return Response.json(await recent(env.DB), {
      headers: { "cache-control": "public, max-age=60" },
    });
  } catch (e) {
    return failure(e);
  }
};
