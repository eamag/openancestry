import { env } from "cloudflare:workers";
import * as api from "#lib/server/api.ts";
import * as site from "#lib/server/site.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
  // The page works without the circle.
  const [latest, totals, tree] = await Promise.all([
    api.recent(env.DB),
    site.totals(),
    site.circle().catch(() => null),
  ]);
  return { totals, tree, runs: latest.runs.slice(0, 5) };
};
