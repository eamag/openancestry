import { visitor } from "#lib/server/http.ts";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ request }) => {
  const { canWrite, person } = await visitor(request);
  return {
    canWrite,
    person: person && { did: person.did, handle: person.handle },
  };
};
