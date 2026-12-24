import { oauth } from "#lib/server/auth/index.ts";

/** Who we are and what we ask for, as people's servers read it at sign-in. */
export const GET = () => Response.json(oauth().metadata);
