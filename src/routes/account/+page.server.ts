import { fail, redirect } from "@sveltejs/kit";
import { APIError } from "better-auth/api";
import { env } from "cloudflare:workers";
import { t } from "#lib/components/text.ts";
import { siteUrl } from "#lib/server/address.ts";
import {
  auth,
  signedIn,
  signOut,
  type Person,
} from "#lib/server/auth/index.ts";
import type { Actions, PageServerLoad, RequestEvent } from "./$types";

const day = (d: unknown) =>
  d ? new Date(d as string).toISOString().slice(0, 10) : null;

export const load: PageServerLoad = async ({ request, setHeaders }) => {
  const person = await signedIn(request);
  if (!person) redirect(303, "/signin");
  setHeaders({ "cache-control": "private, no-store" });
  const [{ apiKeys }, apps, runs] = await Promise.all([
    auth().api.listApiKeys({ headers: request.headers }),
    env.DB.prepare(
      `SELECT c."id", a."name", a."uri" FROM "oauthConsent" c JOIN "oauthClient" a ON a."clientId" = c."clientId" WHERE c."userId" = ?1`,
    )
      .bind(person.id)
      .all<{ id: string; name: string | null }>(),
    env.DB.prepare(
      `SELECT session, COUNT(*) AS n, MAX(added_at) AS added, MAX(undone) AS undone FROM records
			WHERE author = ?1 AND session IS NOT NULL GROUP BY session ORDER BY added DESC LIMIT 50`,
    )
      .bind(person.did)
      .all<{ session: string; n: number; added: number; undone: number }>(),
  ]);
  return {
    me: { did: person.did, handle: person.handle },
    keys: apiKeys.map((k) => ({
      id: k.id,
      name: k.name ?? "",
      start: k.start ?? "",
      made: day(k.createdAt),
      used: day(k.lastRequest),
    })),
    apps: apps.results.map((a) => ({ id: a.id, name: a.name })),
    runs: runs.results.map((r) => ({
      session: r.session,
      n: r.n,
      added: day(r.added),
      undone: !!r.undone,
    })),
  };
};

const mine =
  (
    work: (
      person: Person,
      field: (name: string) => string,
      event: RequestEvent,
    ) => Promise<any>,
  ) =>
  async (event: RequestEvent) => {
    const data = await event.request.formData();
    const person = await signedIn(event.request);
    if (!person) redirect(303, "/signin");
    try {
      return await work(
        person,
        (name) => String(data.get(name) ?? "").trim(),
        event,
      );
    } catch (e) {
      if (e instanceof APIError)
        return fail(400, { error: t("account.failed") });
      throw e;
    }
  };

export const actions: Actions = {
  create: mine(async (person, field, { request }) => {
    const name = field("name");
    if (!name || name.length > 60)
      return fail(400, { error: t("account.needLabel") });
    const { total } = await auth().api.listApiKeys({
      headers: request.headers,
    });
    if (total >= 20) return fail(400, { error: t("account.tooMany") });
    const { key } = await auth().api.createApiKey({
      body: { name, userId: person.id },
    });
    return {
      done: t("done.key"),
      prompt: t("account.prompt", { url: siteUrl(), key }),
    };
  }),
  revoke: mine(async (_person, field, { request }) => {
    await auth().api.deleteApiKey({
      body: { keyId: field("id") },
      headers: request.headers,
    });
    return { done: t("done.revoked") };
  }),
  disconnect: mine(async (person, field) => {
    const app = await env.DB.prepare(
      `SELECT "clientId" FROM "oauthConsent" WHERE "id" = ?1 AND "userId" = ?2`,
    )
      .bind(field("id"), person.id)
      .first<{ clientId: string }>();
    if (app) {
      await env.DB.batch(
        ["oauthAccessToken", "oauthRefreshToken", "oauthConsent"].map((table) =>
          env.DB.prepare(
            `DELETE FROM "${table}" WHERE "clientId" = ?1 AND "userId" = ?2`,
          ).bind(app.clientId, person.id),
        ),
      );
    }
    return { done: t("done.disconnected") };
  }),
  signout: async ({ request }) => {
    await signOut(request);
    redirect(303, "/");
  },
};
