// Settings of Better Auth: browser sessions, keys for agents, and sign-in for connectors.
// No Worker imports, so that scripts/auth-schema.ts can read the tables it needs.
import { apiKey } from "@better-auth/api-key";
import { mcp } from "@better-auth/mcp";
import type { BetterAuthOptions, BetterAuthPlugin } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { jwt } from "better-auth/plugins";
import { isActorIdentifier } from "@atcute/lexicons/syntax";
import * as z from "zod";
import { PUBLIC_NAME } from "../../config.ts";
import { oauthClient, resolver, type AtprotoConfig } from "./atproto.ts";

export const KEY_PREFIX = "og_";
const DAY = 86_400;
const FORM = ["application/x-www-form-urlencoded", "application/json"];

/** A path on this site to go on to, never another site. */
export function pathOnSite(next: unknown, site: string): string {
  try {
    const url = new URL(String(next || "/account"), site);
    return url.origin === new URL(site).origin
      ? url.pathname + url.search
      : "/account";
  } catch {
    return "/account";
  }
}

/** Signing in with an AT Protocol account. atcute speaks the protocol; Better Auth keeps the session. */
const atproto = (c: AtprotoConfig) => {
  const back = (problem: string, next?: string) =>
    `${c.site}/signin?${new URLSearchParams({ error: problem, ...(next && { next }) })}`;
  return {
    id: "atproto",
    schema: {
      user: {
        fields: {
          did: { type: "string", required: true, unique: true, input: false },
          handle: { type: "string", required: true, input: false },
        },
      },
    },
    endpoints: {
      signInAtproto: createAuthEndpoint(
        "/atproto/sign-in",
        {
          method: "POST",
          body: z.object({
            handle: z.string().max(300),
            next: z.string().max(4000).optional(),
          }),
          metadata: { allowedMediaTypes: FORM },
        },
        async (ctx) => {
          const next = pathOnSite(ctx.body.next, c.site);
          const identifier = ctx.body.handle
            .replace(/[\s\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, "")
            .replace(/^(at:\/\/|@)/, "")
            .toLowerCase();
          if (!isActorIdentifier(identifier))
            throw ctx.redirect(back("handle", next));
          let started;
          try {
            started = await oauthClient(c).authorize({
              target: { type: "account", identifier },
              state: { next },
            });
          } catch (e) {
            console.error(
              "sign-in failed",
              e instanceof Error ? e.name : "error",
            );
            throw ctx.redirect(back("handle", next));
          }
          // Ties the answer to this browser, so nobody can be signed in to someone else's account.
          const cookie = ctx.context.createAuthCookie("atproto_state", {
            maxAge: 600,
          });
          await ctx.setSignedCookie(
            cookie.name,
            started.stateId,
            ctx.context.secret,
            cookie.attributes,
          );
          throw ctx.redirect(started.url.toString());
        },
      ),
      callbackAtproto: createAuthEndpoint(
        "/atproto/callback",
        { method: "GET", requireRequest: true },
        async (ctx) => {
          const cookie = ctx.context.createAuthCookie("atproto_state");
          const expectedState =
            (await ctx.getSignedCookie(cookie.name, ctx.context.secret)) || "";
          ctx.setCookie(cookie.name, "", { ...cookie.attributes, maxAge: 0 });
          const params = new URL(ctx.request!.url).searchParams;
          let did: string;
          let handle: string;
          let next: string;
          try {
            const { session, state } = await oauthClient(c).callback(params, {
              expectedState,
            });
            did = session.did;
            next = pathOnSite(
              (state as { next?: string } | undefined)?.next,
              c.site,
            );
            // Checked both ways: the DID names the handle, and the handle names the DID.
            handle = await resolver(c)
              .resolve(session.did)
              .then(
                (a) => a.handle,
                () => "handle.invalid",
              );
          } catch (e) {
            console.error(
              "callback failed",
              e instanceof Error ? e.name : "error",
            );
            throw ctx.redirect(
              back(
                params.get("error") === "access_denied"
                  ? "cancelled"
                  : "failed",
              ),
            );
          }
          const where = [{ field: "did", value: did }];
          let user = await ctx.context.adapter.findOne<{
            id: string;
            handle: string;
          }>({ model: "user", where });
          if (!user) {
            // Better Auth wants an e-mail address. We don't ask for one, so this is only a placeholder.
            user = (await ctx.context.internalAdapter.createUser(
              {
                name: handle,
                handle,
                did,
                email:
                  `${did.replace(/[^a-z0-9]/gi, ".")}@accounts.invalid`.toLowerCase(),
              },
              { method: "atproto" },
            )) as unknown as { id: string; handle: string };
          } else if (user.handle !== handle) {
            await ctx.context.internalAdapter.updateUser(user.id, {
              name: handle,
              handle,
            });
          }
          const session = await ctx.context.internalAdapter.createSession(
            user.id,
          );
          if (!session) throw new APIError("INTERNAL_SERVER_ERROR");
          await setSessionCookie(ctx, { session, user: user as never });
          throw ctx.redirect(c.site + next);
        },
      ),
    },
    rateLimit: [
      {
        pathMatcher: (path) => path.startsWith("/atproto/"),
        window: 60,
        max: 10,
      },
    ],
  } satisfies BetterAuthPlugin;
};

export const authOptions = (c: AtprotoConfig) =>
  ({
    appName: PUBLIC_NAME,
    baseURL: c.site,
    basePath: "/api/auth",
    secret: c.secret,
    database: c.db as never,
    telemetry: { enabled: false },
    // Explains that the request is not valid.
    onAPIError: { errorURL: `${c.site}/connect` },
    session: { expiresIn: 30 * DAY, updateAge: DAY },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: { "/oauth2/register": { window: 3600, max: 20 } },
    },
    advanced: {
      cookiePrefix: "og",
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
    },
    // The session's own token endpoint would hand out tokens that no connector asked for.
    disabledPaths: ["/token"],
    plugins: [
      atproto(c),
      apiKey({
        defaultPrefix: KEY_PREFIX,
        requireName: true,
        maximumNameLength: 60,
        keyExpiration: { disableCustomExpiresTime: true },
        rateLimit: { enabled: true, timeWindow: 60_000, maxRequests: 120 },
      }),
      jwt({ disableSettingJwtHeader: true }),
      mcp({
        loginPage: "/signin",
        consentPage: "/connect",
        resource: `${c.site}/mcp`,
        scopes: ["openid", "offline_access"],
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        clientRegistrationDefaultApplicationType: "infer",
        clientRegistrationDefaultScopes: ["openid", "offline_access"],
      }),
    ],
  }) satisfies BetterAuthOptions;
