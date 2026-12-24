// Read-only lists the website needs and api.ts does not offer.
// Anything rejected, undone or removed is left out, as in api.ts.
import { env } from "cloudflare:workers";
import * as api from "./api.ts";
import { latinName } from "../components/places.ts";
import { placeId } from "../components/urls.ts";
import { count } from "./cost.ts";
import { ancestors } from "./tree.ts";
import { SLOTS } from "./db.ts";
import { snapshot } from "./snapshots.ts";

const HOUR = 3_600_000;
type Row = Record<string, any>;
type Verdict = {
  uri: string;
  subject: string;
  decision: string;
  field?: string;
  value?: string;
  by?: { kind: string; name?: string };
  checkedScan?: boolean;
};

async function all<T = Row>(sql: string, ...params: unknown[]): Promise<T[]> {
  return count(
    await env.DB.prepare(sql)
      .bind(...params)
      .all<T>(),
    sql,
  ).results;
}

/** Entries of readings that are not undone. An entry read twice counts once. */
const ENTRIES = `SELECT r.doc, MAX(e.eid) AS eid, MAX(e.n) AS n, MAX(e.year) AS year, MAX(e.pid) AS pid FROM records r
  CROSS JOIN entries e ON e.eid BETWEEN r.id * ${SLOTS} AND r.id * ${SLOTS} + ${SLOTS - 1} WHERE r.type = 'reading' AND r.undone = 0 AND e.n > 0`;
const liveRecord = (
  r: string,
) => `${r}.undone = 0 AND ${r}.removed = 0 AND NOT EXISTS (SELECT 1 FROM claims c JOIN records v ON v.uri = c.verdict
  WHERE c.key = 'rec|' || ${r}.uri AND c.rejected = 1 AND v.undone = 0)`;

export type Doc = {
  id: string;
  title: string;
  archive: string;
  reference: string;
  kinds: string[];
  from: number | null;
  to: number | null;
  pages: number | null;
  read: number;
  places: { name: string; country?: string; wikidata?: string }[];
  sources: { url?: string; rights?: string; access?: string; kind?: string }[];
  /** Whose index the entries were copied from, if nobody has read the pages themselves. */
  copied: string | null;
};

/** Of the documents given, or all, those with entries copied from an index only, and whose index. */
export async function copied(docs?: string[]): Promise<Map<string, string>> {
  const rows = await all(
    `SELECT r.doc, MIN(COALESCE(r.reader_kind = 'index', 0)) AS only,
		        MIN(r.reader) AS name
		 FROM records r WHERE r.type = 'reading' AND ${liveRecord("r")}
		   ${docs ? "AND r.doc IN (SELECT value FROM json_each(?1))" : ""}
		 GROUP BY r.doc HAVING only = 1`,
    ...(docs ? [JSON.stringify(docs)] : []),
  );
  return new Map(rows.map((r) => [r.doc, (r.name ?? "") as string]));
}

/** Every document once, with the number of pages that have a reading. */
export const documents = (): Promise<Doc[]> =>
  snapshot(env.DB, "documents", makeDocuments);
async function makeDocuments(): Promise<Doc[]> {
  const [copies, rows, read] = await Promise.all([
    copied(),
    all(
      `SELECT r.doc, r.json FROM records r WHERE r.type = 'document' AND ${liveRecord("r")} ORDER BY r.added_at LIMIT 5000`,
    ),
    all(
      `SELECT r.doc, COUNT(DISTINCT r.page) AS n FROM records r WHERE r.type = 'reading' AND ${liveRecord("r")} GROUP BY r.doc`,
    ),
  ]);
  const counts = new Map(read.map((r) => [r.doc, r.n as number]));
  const out = new Map<string, Doc>();
  for (const row of rows) {
    if (out.has(row.doc)) continue;
    const d = JSON.parse(row.json);
    out.set(row.doc, {
      id: row.doc,
      title: d.title,
      archive: d.archive,
      reference: d.reference,
      kinds: d.recordKinds ?? [],
      from: d.yearFrom ?? null,
      to: d.yearTo ?? null,
      pages: d.pages ?? null,
      read: counts.get(row.doc) ?? 0,
      places: d.places ?? [],
      sources: d.sources ?? [],
      copied: copies.get(row.doc) ?? null,
    });
  }
  return [...out.values()].sort(
    (a, b) =>
      (a.from ?? 9999) - (b.from ?? 9999) || a.title.localeCompare(b.title),
  );
}

export const norm = (name: string) =>
  name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}/]+/gu, " ")
    .trim();

/** Countries of records and of the people in them, those with most people first. */
export const countries = (): Promise<string[]> =>
  snapshot(env.DB, "countries", async () => {
    const rows = await all(`SELECT c, SUM(n) AS n FROM (
	    SELECT COALESCE(p.country, m.country) AS c, SUM(x.n) AS n FROM (${ENTRIES} GROUP BY e.k) x LEFT JOIN places p ON p.pid = x.pid
	      LEFT JOIN doc_main d ON d.doc = x.doc LEFT JOIN places m ON m.pid = d.pid GROUP BY 1
	    UNION ALL SELECT p.country, COUNT(*) FROM people q JOIN places p ON p.pid = q.residence GROUP BY 1)
	  WHERE c IS NOT NULL GROUP BY c ORDER BY n DESC LIMIT 60`);
    return rows.map((r) => r.c as string);
  });

/** The largest family tree, for the home page. Taking anyone out deletes it at once: see touch(). */
export const circle = () =>
  snapshot(
    env.DB,
    "circle",
    async () => {
      const id = await api.largestTree(env.DB);
      if (!id) return null;
      const cache = new Map<string, Promise<any>>();
      return ancestors(id, (address) => {
        if (!cache.has(address))
          cache.set(address, api.open(env.DB, { id: address }) as Promise<any>);
        return cache.get(address)!;
      });
    },
    null,
    6 * HOUR,
  );

/** Names in all readings. One person in two records counts twice. */
export const totals = (): Promise<{ names: number; countries: number }> =>
  snapshot(
    env.DB,
    "totals",
    async () => {
      const [row] = await all(
        `SELECT SUM(n) AS names FROM (${ENTRIES} GROUP BY e.k)`,
      );
      return { names: row?.names ?? 0, countries: (await countries()).length };
    },
    undefined,
    6 * HOUR,
  );

export type Place = {
  id: string;
  name: string;
  label: string;
  norm: string;
  country: string | null;
  wikidata: string | null;
  lat: number | null;
  lon: number | null;
  entries: number;
  documents: number;
};

const number = (v: unknown) =>
  v === null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v);

/** Parishes and towns, as map() merges them. */
export async function places(): Promise<Place[]> {
  const [{ places }, docs] = await Promise.all([api.map(env.DB), documents()]);
  const named = docs.flatMap((d) => d.places);
  return places.map((p) => ({
    id: placeId(p.place, p.country),
    name: p.place,
    label: latinName(p.place, p.wikidata, named),
    norm: norm(p.place),
    country: p.country,
    wikidata: p.wikidata,
    lat: number(p.lat),
    lon: number(p.lon),
    entries: p.entries,
    documents: p.documents,
  }));
}

/** The place a document belongs to: its first place, matched as map() does. */
export function placeOf(
  all: Place[],
  name: { name: string; country?: string; wikidata?: string } | undefined,
) {
  if (!name) return undefined;
  const country = name.country?.toUpperCase() ?? null;
  return (
    all.find((p) => name.wikidata && p.wikidata === name.wikidata) ??
    all.find((p) => p.norm === norm(name.name) && p.country === country)
  );
}

/** Entries per place and decade, for the year filter. map() only gives totals. */
export const decades = (
  all_: Place[],
): Promise<Record<string, Record<number, number>>> =>
  snapshot(
    env.DB,
    "decades",
    async () => {
      const rows = await all(
        `SELECT x.doc, p.name AS place, p.country, (x.year / 10) * 10 AS decade, COUNT(*) AS n
		 FROM (${ENTRIES} AND e.year IS NOT NULL GROUP BY e.k) x LEFT JOIN places p ON p.pid = x.pid AND NOT EXISTS (SELECT 1 FROM doc_main d WHERE d.doc = x.doc)
		 GROUP BY x.doc, p.pid, decade`,
      );
      const docs = new Map((await documents()).map((d) => [d.id, d.places[0]]));
      const known = new Map<string, Place | undefined>();
      const out: Record<string, Record<number, number>> = {};
      for (const r of rows) {
        const name =
          docs.get(r.doc) ??
          (r.place
            ? { name: r.place as string, country: r.country ?? undefined }
            : undefined);
        const key = JSON.stringify(name);
        if (!known.has(key)) known.set(key, placeOf(all_, name));
        const place = known.get(key);
        if (!place) continue;
        const counts = (out[place.id] ??= {});
        counts[r.decade] = (counts[r.decade] ?? 0) + r.n;
      }
      return out;
    },
    undefined,
    HOUR,
  );

/** The parish or town that holds a farm or street with this address part. */
export async function parishOf(
  id: string,
): Promise<{ name: string; country: string | null } | undefined> {
  const [country = "", ...words] = id.split("-");
  const rows = await all(
    `SELECT m.name, m.country FROM places p CROSS JOIN entries e ON e.pid = p.pid CROSS JOIN records r ON r.id = e.eid >> 16 AND r.undone = 0
		   CROSS JOIN doc_main d ON d.doc = r.doc CROSS JOIN places m ON m.pid = d.pid
		 WHERE p.norm = ?1 AND lower(COALESCE(p.country, m.country, 'xx')) = ?2 LIMIT 1`,
    words.join(" "),
    country,
  );
  return rows[0] as { name: string; country: string | null } | undefined;
}

/** The most common surnames in the documents of a place, or in entries that name it if it has none. */
export const surnames = (
  place: string,
  country: string | null,
  docs: string[],
): Promise<{ surname: string; n: number }[]> =>
  snapshot(
    env.DB,
    `surnames:${country}|${place}`,
    () =>
      all<{ surname: string; n: number }>(
        `SELECT p.surname, COUNT(*) AS n FROM (
		   SELECT e.eid, e.n FROM records r CROSS JOIN entries e ON e.eid BETWEEN r.id * ${SLOTS} AND r.id * ${SLOTS} + ${SLOTS - 1}
		     WHERE r.doc IN (SELECT value FROM json_each(?3)) AND r.type = 'reading' AND r.undone = 0
		   UNION SELECT e.eid, e.n FROM places p CROSS JOIN entries e ON e.pid = p.pid CROSS JOIN records r ON r.id = e.eid >> 16 AND r.undone = 0
		     WHERE json_array_length(?3) = 0 AND p.norm = ?1 AND (?2 IS NULL OR p.country = ?2)
		   LIMIT 20000) x CROSS JOIN people p ON p.mid BETWEEN x.eid AND x.eid + x.n - 1
		 WHERE p.surname IS NOT NULL GROUP BY p.surname ORDER BY n DESC, p.surname LIMIT 60`,
        place,
        country,
        JSON.stringify(docs),
      ),
    undefined,
    24 * HOUR,
  );

export async function verdicts(subjects: string[]): Promise<Verdict[]> {
  const rows = await all(
    `SELECT r.uri, r.json FROM records r WHERE r.subject IN (SELECT value FROM json_each(?1))
		 AND r.type = 'verdict' AND r.undone = 0 AND r.removed = 0 ORDER BY r.added_at, r.id`,
    JSON.stringify(subjects),
  );
  return rows.map((r) => ({ ...JSON.parse(r.json), uri: r.uri as string }));
}

export async function run(session: string) {
  const rows = await all(
    `SELECT type, json, undone, removed, doc, page, added_at, author, (SELECT handle FROM "user" WHERE did = author) AS handle FROM records WHERE session = ?1 ORDER BY added_at, id LIMIT 2000`,
    session,
  );
  if (!rows.length) return null;
  const titles = new Map((await documents()).map((d) => [d.id, d.title]));
  const shown = rows
    .filter((r) => !r.removed)
    .map((r): Row => ({ ...r, record: JSON.parse(r.json) }));
  const total = (type: string) => rows.filter((r) => r.type === type).length;
  const pages = shown
    .filter((r) => r.type === "reading")
    .map((r) => ({
      doc: r.doc as string,
      page: r.page as number,
      title: titles.get(r.doc) ?? r.doc,
      entries: (r.record.entries?.length ?? 0) as number,
    }));
  const makers = shown
    .map((r) => r.record.reader ?? r.record.by)
    .filter(Boolean);
  const names = (index: boolean) => [
    ...new Set(
      makers
        .filter((m) => (m.kind === "index") === index)
        .map((m) => (m.name ?? m.kind) as string),
    ),
  ];
  return {
    session,
    author: (rows[0]!.author ?? null) as string | null,
    handle: (rows[0]!.handle ?? null) as string | null,
    deleted: rows.every((r) => r.removed),
    undone: rows.some((r) => r.undone),
    added: new Date(Math.max(...rows.map((r) => r.added_at))).toISOString(),
    counts: ["document", "reading", "link", "emptySearch", "verdict", "comment"]
      .map((type) => ({ type, n: total(type) }))
      .filter((c) => c.n),
    by: names(false),
    copiedFrom: names(true),
    documents: shown
      .filter((r) => r.type === "document")
      .map((r) => ({ id: r.doc as string, title: r.record.title as string })),
    pages,
  };
}
