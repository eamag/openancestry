import * as site from "#lib/server/site.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
  const places = await site.places();
  const decades = await site.decades(places);
  return {
    points: places.map((p) => ({ ...p, decades: decades[p.id] ?? {} })),
  };
};
