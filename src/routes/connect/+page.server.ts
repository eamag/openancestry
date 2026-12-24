import { error, redirect } from "@sveltejs/kit";
import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { t } from "#lib/components/text.ts";
import { auth, signedIn } from "#lib/server/auth/index.ts";
import type { Actions, PageServerLoad, RequestEvent } from "./$types";

/** The part of the address that Better Auth signed, if it is untouched and still fresh. */
async function query(url: URL): Promise<string> {
  const params = url.searchParams;
  const signed = new Set(["sig", "ba_param", ...params.getAll("ba_param")]);
  const found = new URLSearchParams(
    [...params].filter(([key]) => signed.has(key)),
  ).toString();
  const { secret } = await auth().$context;
  if (!(await verifyOAuthQueryParams(found, secret)))
    error(400, t("connect.bad"));
  return found;
}

export const load: PageServerLoad = async ({ url, request, setHeaders }) => {
  const params = new URLSearchParams(await query(url));
  const person = await signedIn(request);
  if (!person) redirect(303, "/signin");
  // Nobody may show this page inside theirs and trick people into pressing the button.
  setHeaders({
    "cache-control": "private, no-store",
    "content-security-policy": "frame-ancestors 'none'",
  });
  const client = await auth().api.getOAuthClientPublic({
    query: { client_id: params.get("client_id")! },
    headers: request.headers,
  });
  const target = new URL(params.get("redirect_uri")!);
  return {
    app: client.client_name || t("account.unnamed"),
    handle: person.handle,
    host: target.host || target.protocol,
  };
};

const answer =
  (accept: boolean) =>
  async ({ url, request }: RequestEvent) => {
    const oauth_query = await query(url);
    if (!(await signedIn(request))) redirect(303, "/signin");
    const result = await auth().api.oauth2Consent({
      body: { accept, oauth_query },
      headers: request.headers,
    });
    redirect(303, result.url, { external: true });
  };

export const actions: Actions = { allow: answer(true), deny: answer(false) };
