import type { Handle } from "@sveltejs/kit/hooks";
import { auth, isAuthPath } from "./lib/server/auth/index.ts";
import { kept } from "./lib/server/cache.ts";
import { textFile } from "./lib/server/guides.ts";

/** A form that another website sends in the reader's name. Connectors fetch tokens from their own servers, without cookies. */
function forged(request: Request, url: URL): boolean {
  if (
    ["GET", "HEAD", "OPTIONS"].includes(request.method) ||
    /^\/api\/auth\/oauth2\/(token|revoke)$/.test(url.pathname)
  )
    return false;
  const type = (request.headers.get("content-type") ?? "text/plain")
    .split(";")[0]!
    .trim()
    .toLowerCase();
  return (
    [
      "application/x-www-form-urlencoded",
      "multipart/form-data",
      "text/plain",
    ].includes(type) && request.headers.get("origin") !== url.origin
  );
}

/** Sign-in endpoints go to Better Auth. Programs that ask for Markdown before HTML get the agent instructions at the bare address. */
export const handle: Handle = async ({ event, resolve }) => {
  if (forged(event.request, event.url))
    return new Response("Forms work only from this website.", { status: 403 });
  if (isAuthPath(event.url.pathname)) return auth().handler(event.request);
  if (event.url.pathname !== "/" || event.request.method !== "GET")
    return kept(event, () => resolve(event));
  const accept = event.request.headers.get("accept") ?? "";
  const markdown = accept.indexOf("text/markdown");
  const html = accept.indexOf("text/html");
  const response =
    markdown >= 0 && (html < 0 || markdown < html)
      ? textFile("skill/SKILL.md")
      : await kept(event, () => resolve(event));
  response.headers.append("vary", "Accept");
  return response;
};
