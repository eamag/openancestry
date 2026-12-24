import { redirect } from "@sveltejs/kit";
import { signedIn } from "#lib/server/auth/index.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url, request }) => {
  let next = url.searchParams.get("next") ?? "";
  // A connector sent its person here. After sign-in the same request starts again, now with a session.
  if (url.searchParams.has("client_id") && url.searchParams.has("sig")) {
    const signed = new Set(["sig", "exp", "ba_param", "prompt"]);
    const query = new URLSearchParams(
      [...url.searchParams].filter(
        ([k]) => !signed.has(k) && !k.startsWith("ba_"),
      ),
    );
    next = `/api/auth/oauth2/authorize?${query}`;
  } else if (await signedIn(request)) redirect(303, "/account");
  const error = url.searchParams.get("error");
  return {
    next,
    error:
      error === "handle" || error === "cancelled" || error === "failed"
        ? error
        : null,
  };
};
