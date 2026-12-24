import { siteUrl } from "#lib/server/address.ts";
import * as site from "#lib/server/site.ts";

/** Pages for search engines: the site's own, places, and documents that have been read. People are found from there. */
export const GET = async () => {
  const [places, documents] = await Promise.all([
    site.places(),
    site.documents(),
  ]);
  const paths = [
    "/",
    "/people",
    "/map",
    "/sources",
    "/about",
    "/privacy",
    "/download",
    "/agent.md",
    ...places.map((p) => `/place/${encodeURIComponent(p.id)}`),
    ...documents
      .filter((d) => d.read)
      .map((d) => `/d/${encodeURIComponent(d.id)}`),
  ].slice(0, 50_000);
  const xml = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/'/g, "&apos;");
  const body = paths
    .map((p) => `<url><loc>${xml(siteUrl() + p)}</loc></url>`)
    .join("\n");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
    {
      headers: { "content-type": "application/xml; charset=utf-8" },
    },
  );
};
