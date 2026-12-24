import { countryName } from "#lib/components/text.ts";
import { guideSites } from "../guides.server.ts";
import * as site from "#lib/server/site.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
  const documents = await site.documents();
  const sites = guideSites();
  // Coverage: the documents here, by country and archive.
  type Cover = {
    country: string;
    archive: string;
    documents: number;
    read: number;
    from: number | null;
    to: number | null;
    rights: Set<string>;
  };
  const cover = new Map<string, Cover>();
  for (const d of documents) {
    const country = countryName(d.places[0]?.country);
    const key = `${country}|${d.archive}`;
    const c = cover.get(key) ?? {
      country,
      archive: d.archive,
      documents: 0,
      read: 0,
      from: null,
      to: null,
      rights: new Set(),
    };
    c.documents++;
    if (d.read) c.read++;
    if (d.from !== null) c.from = Math.min(c.from ?? d.from, d.from);
    if (d.to !== null) c.to = Math.max(c.to ?? d.to, d.to);
    for (const s of d.sources) c.rights.add(s.rights ?? "unknown");
    cover.set(key, c);
  }
  const holdings = [...cover.values()].map((c) => ({
    ...c,
    rights: [...c.rights],
  }));
  const countries = [
    ...new Set([
      ...holdings.map((h) => h.country),
      ...sites.map((s) => s.country),
    ]),
  ].sort();
  return {
    countries: countries.map((name) => ({
      name,
      holdings: holdings
        .filter((h) => h.country === name)
        .sort((a, b) => a.archive.localeCompare(b.archive)),
      sites: sites.filter((s) => s.country === name),
    })),
  };
};
