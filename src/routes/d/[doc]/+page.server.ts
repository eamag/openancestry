import { error } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import * as api from "#lib/server/api.ts";
import { parseAddress } from "#lib/records.ts";
import * as site from "#lib/server/site.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params }) => {
  if (!parseAddress(params.doc)) error(404, "No document with that ID.");
  try {
    return {
      doc: (await api.open(env.DB, { id: params.doc, comments: true })) as any,
      copied: (await site.copied([params.doc])).get(params.doc) ?? null,
    };
  } catch (e) {
    if (e instanceof api.ApiError) error(e.status, e.message);
    throw e;
  }
};
