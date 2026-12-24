// Sign-in inside the Worker: which person a request belongs to.
import { getRequestEvent } from "$app/server";
import { env } from "cloudflare:workers";
import { betterAuth } from "better-auth";
import { sveltekitCookies } from "better-auth/svelte-kit";
import { requireMcpAuth } from "@better-auth/mcp";
import { siteUrl } from "../address.ts";
import type { Author } from "../author.ts";
import { authorFor, oauthClient, type AtprotoConfig } from "./atproto.ts";
import { authOptions, KEY_PREFIX } from "./options.ts";

/** Everything loose about local sign-in depends on this being an address only this computer can reach. */
const LOOPBACK = /^http:\/\/127\.0\.0\.1:\d+$/;

const config = (): AtprotoConfig => {
  const site = siteUrl();
  const local = LOOPBACK.test(site);
  const secret =
    env.BETTER_AUTH_SECRET ??
    (local ? "local-development-secret-not-for-the-web" : undefined);
  if (!secret) throw new Error("The secret BETTER_AUTH_SECRET is not set.");
  return {
    db: env.DB,
    site,
    secret,
    key: env.ATPROTO_KEY,
    ...(local && { local: { plc: env.PLC_URL, pds: env.PDS_URL } }),
  };
};

const create = () => {
  const options = authOptions(config());
  return betterAuth({
    ...options,
    plugins: [...options.plugins, sveltekitCookies(getRequestEvent)],
  });
};
let made: ReturnType<typeof create> | undefined;
export const auth = () => (made ??= create());
export const oauth = () => oauthClient(config());

/** Only these reach Better Auth's router. The rest of its endpoints are used through `auth().api` or not at all. */
const OPEN =
  /^(\/api\/auth\/(atproto\/(sign-in|callback)|oauth2\/(authorize|token|register|revoke)|jwks|\.well-known\/[a-z-]+)|\/\.well-known\/(oauth-authorization-server|oauth-protected-resource|openid-configuration)(\/.*)?)$/;
export const isAuthPath = (path: string) => OPEN.test(path);

export type Person = { id: string; did: string; handle: string };
const person = (user: Record<string, any>): Person => ({
  id: user.id,
  did: user.did,
  handle: user.handle,
});

/** The person whose browser this is, from the session cookie. */
export async function signedIn(request: Request): Promise<Person | null> {
  if (!request.headers.has("cookie")) return null;
  const found = await auth().api.getSession({ headers: request.headers });
  return found ? person(found.user) : null;
}

const byId = async (id: string) => {
  const row = await env.DB.prepare(
    `SELECT id, did, handle FROM "user" WHERE id = ?1`,
  )
    .bind(id)
    .first<Person>();
  return row && person(row);
};

/** The person who made this agent key. */
export async function keyOwner(
  key: string,
): Promise<{ person: Person } | { error: string; status: number }> {
  const {
    valid,
    error,
    key: found,
  } = await auth().api.verifyApiKey({ body: { key } });
  if (!valid || !found) {
    return error?.code === "RATE_LIMITED" ||
      error?.code === "RATE_LIMIT_EXCEEDED"
      ? {
          error:
            "This key sent more than 120 requests in a minute. Wait a minute.",
          status: 429,
        }
      : {
          error: "This key is not valid. Make a new one on the account page.",
          status: 401,
        };
  }
  const owner = await byId(found.referenceId);
  return owner
    ? { person: owner }
    : { error: "This key is not valid.", status: 401 };
}

export { KEY_PREFIX };
export const authorOf = (p: Person): Author => authorFor(config(), p);

/** Runs the handler for a connector's token, or answers with the challenge that makes it ask the person to sign in. */
export const forConnector = (
  handler: (who: Person) => Response | Promise<Response>,
) =>
  requireMcpAuth(
    auth(),
    async (_request, claims) => {
      const who = claims.sub ? await byId(claims.sub) : null;
      // Tokens stay valid for an hour. Disconnecting on the account page has to work at once.
      const allowed =
        who &&
        (await env.DB.prepare(
          `SELECT 1 FROM "oauthConsent" WHERE "userId" = ?1 AND "clientId" = ?2`,
        )
          .bind(who.id, String(claims.azp))
          .first());
      return allowed
        ? handler(who)
        : Response.json(
            { error: "This connector was disconnected." },
            {
              status: 401,
              headers: { "www-authenticate": 'Bearer error="invalid_token"' },
            },
          );
    },
    { resource: `${siteUrl()}/mcp` },
  );

/** Ends the browser session. The account's tokens go too, unless a key, a connector or another browser still needs them. */
export async function signOut(request: Request) {
  const who = await signedIn(request);
  await auth().api.signOut({ headers: request.headers });
  if (!who) return;
  const used = await env.DB.prepare(
    `SELECT 1 WHERE EXISTS (SELECT 1 FROM "apikey" WHERE "referenceId" = ?1) OR EXISTS (SELECT 1 FROM "oauthConsent" WHERE "userId" = ?1)
       OR EXISTS (SELECT 1 FROM "session" WHERE "userId" = ?1 AND "expiresAt" > ?2)`,
  )
    .bind(who.id, new Date().toISOString())
    .first();
  if (!used)
    await oauth()
      .revoke(who.did)
      .catch((e: unknown) =>
        console.error("revoke failed", e instanceof Error ? e.name : "error"),
      );
}
