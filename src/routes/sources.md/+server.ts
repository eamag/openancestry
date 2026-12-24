// The list of sources for agents: the sites whose terms we checked.
import { countryName } from "#lib/components/text.ts";
import { siteUrl } from "#lib/server/address.ts";
import { guideSites } from "../guides.server.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ url }) => {
  const code = url.searchParams.get("country")?.toUpperCase();
  if (code && !/^[A-Z]{2}$/.test(code))
    return new Response(
      "country must be a two-letter code, for example SE.\n",
      { status: 400 },
    );
  const wanted = code && countryName(code);
  const checked = guideSites().filter((s) => !wanted || s.country === wanted);
  const out = [
    `# Sources${wanted ? `: ${wanted}` : ""}`,
    "",
    'Where to look for records. To suggest a site that is missing, see "Suggesting a source" in ' +
      siteUrl() +
      "/agent.md.",
    ...(wanted ? [] : ["", "One country: add `?country=SE` to this address."]),
    "",
    ...checked.map(
      (s) => `- ${s.country}: ${s.name}. ${s.use}. Terms: ${s.terms}`,
    ),
    ...(checked.length ? [] : ["No sites listed yet."]),
    "",
  ];
  return new Response(out.join("\n"), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
};
