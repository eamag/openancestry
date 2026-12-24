import { env } from "cloudflare:workers";
import {
  authorOf,
  forConnector,
  KEY_PREFIX,
} from "../../lib/server/auth/index.ts";
import {
  bearer,
  failure,
  isProjectToken,
  programWriter,
  type Writer,
} from "../../lib/server/http.ts";
import { isWriteTool, mcpHandler } from "../../lib/server/mcp.ts";
import type { RequestHandler } from "./$types";

/** Does this request call a tool that writes? */
async function writes(request: Request): Promise<boolean> {
  if (request.method !== "POST") return false;
  try {
    return [await request.clone().json()]
      .flat()
      .some(
        (m: any) => m?.method === "tools/call" && isWriteTool(m.params?.name),
      );
  } catch {
    return false;
  }
}

/** Reading needs no account. Writing without one gets the answer that makes a connector ask its person to sign in. */
const handle: RequestHandler = async ({ request }) => {
  const run = (writer: Writer | null) =>
    mcpHandler(env.DB, writer).fetch(request);
  try {
    const token = bearer(request);
    if (token && !token.startsWith(KEY_PREFIX) && !isProjectToken(token))
      return await forConnector((who) => run({ author: authorOf(who) }))(
        request,
      );
    const writer = await programWriter(request);
    if (!writer && (await writes(request)))
      return await forConnector((who) => run({ author: authorOf(who) }))(
        request,
      );
    return await run(writer);
  } catch (e) {
    return failure(e);
  }
};

export const GET = handle;
export const POST = handle;
export const DELETE = handle;
export const OPTIONS = handle;
