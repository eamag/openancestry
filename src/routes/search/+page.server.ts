import { redirect } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import * as api from "#lib/server/api.ts";
import { countryName } from "#lib/components/text.ts";
import {
  documentUrl,
  entryUrl,
  pageUrl,
  personUrl,
  webUrl,
} from "#lib/components/urls.ts";
import { parseAddress } from "#lib/records.ts";
import * as site from "#lib/server/site.ts";
import { guideSites } from "../guides.server.ts";
import type { PageServerLoad } from "./$types";

const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
/** Every country, by its English name. */
const COUNTRIES = LETTERS.flatMap((a) => LETTERS.map((b) => a + b))
  .map((code) => ({ code, name: countryName(code) }))
  .filter(
    (c) =>
      c.name !== c.code &&
      !["EU", "EZ", "UN", "XA", "XB", "ZZ", "QO"].includes(c.code),
  )
  // Retired codes, such as DD, become today's.
  .filter((c) => new Intl.Locale(`und-${c.code}`).region === c.code)
  .sort((a, b) => a.name.localeCompare(b.name));

export const load: PageServerLoad = async ({ url }) => {
  const get = (k: string) =>
    url.searchParams.get(k)?.trim().slice(0, 200) ?? "";
  const query = {
    name: get("name"),
    place: get("place"),
    country: get("country"),
    from: get("from"),
    to: get("to"),
  };

  // An ID or address typed into the box goes straight to its screen.
  const address = parseAddress(query.name);
  if (address) {
    const { docId, page, entry, role } = address;
    redirect(
      303,
      role
        ? personUrl(query.name)
        : entry
          ? entryUrl(query.name)
          : page !== undefined
            ? pageUrl(docId, page)
            : documentUrl(docId),
    );
  }
  if (!Object.values(query).some(Boolean))
    return {
      query,
      results: null,
      documents: [],
      places: [],
      error: null,
      nothing: null,
    };

  let results: Awaited<ReturnType<typeof api.search>> | null = null;
  let error: string | null = null;
  try {
    results = await api.search(env.DB, { ...query, limit: 30 });
  } catch (e) {
    if (!(e instanceof api.ApiError)) throw e;
    error = e.message;
  }

  // Documents and places matching the words, which search() does not list.
  const { norm } = site;
  const words = [query.name, query.place].map(norm).filter(Boolean);
  const [docs, places] = await Promise.all([site.documents(), site.places()]);
  const from = Number(query.from) || 0;
  const to = Number(query.to) || 9999;
  const country = query.country.toUpperCase();
  const about = (d: (typeof docs)[number]) =>
    norm(
      [d.title, d.reference, d.archive, ...d.places.map((p) => p.name)].join(
        " ",
      ),
    );
  const documents = docs
    .filter(
      (d) =>
        (d.from ?? 0) <= to &&
        (d.to ?? 9999) >= from &&
        (!country ||
          d.places.some((p) => p.country?.toUpperCase() === country)) &&
        (!query.name || about(d).includes(norm(query.name))) &&
        (!query.place ||
          d.places.some((p) => norm(p.name).includes(norm(query.place)))),
    )
    .slice(0, 40);
  const matching = places
    .filter(
      (p) =>
        (!country || p.country === country) &&
        (words.length
          ? words.some((w) => p.norm.includes(w) || norm(p.label).includes(w))
          : true),
    )
    .slice(0, 40);

  // Say where an entry was copied from an index, and give a parish its Latin name too.
  if (results) {
    const copies = new Map(docs.map((d) => [d.id, d.copied]));
    const label = (name?: string) =>
      places.find((p) => p.name === name)?.label ?? name;
    results = {
      ...results,
      people: results.people.map((p) => ({
        ...p,
        status:
          p.status === "read once" && copies.get(p.id.split("/")[0]!)
            ? "index"
            : p.status,
        documentPlace: label(
          p.documentPlace ??
            (places.some((x) => x.name === p.place) ? p.place : undefined),
        ),
        place: places.some((x) => x.name === p.place) ? undefined : p.place,
      })),
    };
  }

  // A place or a book typed into the name box was found, even if no person was.
  const found =
    !results ||
    results.people.some((p) => !p.weak) ||
    (query.name && !query.place && documents.length + matching.length > 0);
  return {
    query,
    results,
    documents,
    places: matching,
    error,
    nothing: found ? null : await instead(),
  };

  /** What to offer when nobody was found: the same name elsewhere, unread books and sites for the country. */
  async function instead() {
    // The country asked for, or the one that the place names or lies in.
    const parts = query.place.split(",").map(norm).filter(Boolean);
    const named = COUNTRIES.find((c) => parts.includes(norm(c.name)))?.code;
    const code =
      country ||
      named ||
      places.find((p) => p.country && parts.includes(p.norm))?.country ||
      "";
    const wider =
      query.name && (query.place || country || query.from || query.to)
        ? ((
            await api
              .search(env.DB, {
                name: query.name,
                ...(named && { country: named }),
                limit: 6,
              })
              .catch(() => null)
          )?.people.filter((p) => !p.weak) ?? [])
        : [];
    return {
      country: code,
      countries: COUNTRIES,
      wider: wider.map((p) => ({
        id: p.id as string,
        name: p.name as string,
        year: p.year as number | undefined,
        place: (p.documentPlace ?? p.place) as string | undefined,
      })),
      unread: code
        ? docs
            .filter(
              (d) =>
                d.pages &&
                d.read < d.pages &&
                !d.copied &&
                (d.from ?? 0) <= to &&
                (d.to ?? 9999) >= from &&
                d.places.some((p) => p.country?.toUpperCase() === code),
            )
            .slice(0, 5)
            .map((d) => ({
              id: d.id,
              title: d.title,
              unreadPages: d.pages! - d.read,
            }))
        : [],
      sites: code
        ? guideSites()
            .filter((x) => x.country === countryName(code) && webUrl(x.url))
            .map((x) => ({ name: x.name, url: x.url }))
        : [],
      most: (await site.countries()).slice(0, 3).map(countryName),
    };
  }
};
