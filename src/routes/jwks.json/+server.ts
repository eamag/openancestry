import { oauth } from "#lib/server/auth/index.ts";

/** Public keys that prove to people's servers that a request comes from this site. */
export const GET = () => {
  const keys = oauth().jwks;
  return keys
    ? Response.json(keys)
    : new Response("Not used on this computer.", { status: 404 });
};
