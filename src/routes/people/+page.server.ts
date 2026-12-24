import { error } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import * as api from "#lib/server/api.ts";
import * as site from "#lib/server/site.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url }) => {
  const letter = url.searchParams.get("letter") ?? "";
  const country = url.searchParams.get("country") ?? "";
  const offset = url.searchParams.get("offset") ?? "";
  try {
    const [list, countries] = await Promise.all([
      api.people(env.DB, { letter, country, offset }),
      site.countries(),
    ]);
    return { ...list, letter, country, offset, countries };
  } catch (e) {
    if (e instanceof api.ApiError) error(e.status, e.message);
    throw e;
  }
};
