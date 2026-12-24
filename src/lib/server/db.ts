// How a record becomes rows. Used by the Worker and by scripts/load.ts, so no Worker imports.
import { createHash } from "node:crypto";
import { NAMESPACE, PUBLIC_URL } from "../config.ts";
import { givenGroup, nameKeys, toLatin } from "../names.ts";
import {
  clean,
  documentId,
  mentionAddress,
  type DocumentRecord,
  type Person,
  type ReadingRecord,
} from "../records.ts";

export type Param = string | number | null;
export type Stmt = [sql: string, params: Param[]];
export type Rec = Record<string, any> & { $type: string };
export type ClaimRow = { key: string; rejected: boolean };

export const typeOf = (record: Rec) => record.$type.slice(NAMESPACE.length + 1);
/** Records of the project itself have its domain in place of an account. */
export const uriFor = (type: string, rkey: string, did?: string) =>
  `at://${did ?? new URL(PUBLIC_URL).host}/${NAMESPACE}.${type}/${rkey}`;

export const fingerprint = (address: string) =>
  createHash("sha256").update(address).digest("hex");

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    return `{${Object.keys(o)
      .sort()
      .filter((k) => o[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/** Same content gives the same hash, whenever and by whichever run it was sent. */
export function hashOf(record: Rec): string {
  const { createdAt: _c, session: _s, ...rest } = record;
  return createHash("sha256").update(canonical(rest)).digest("hex");
}

/** A short number for a text. `bytes` 4 for search keys, where a rare clash does no harm; 6 where the text is checked again. */
function hashInt(text: string, bytes: 4 | 6): number {
  const h = createHash("sha256").update(text).digest();
  return bytes === 4 ? h.readInt32BE(0) : h.readUIntBE(0, 6);
}
const keyCache = new Map<string, number>();
export function keyOf(key: string): number {
  let k = keyCache.get(key);
  if (k === undefined) {
    if (keyCache.size > 50_000) keyCache.clear();
    keyCache.set(key, (k = hashInt(key, 4)));
  }
  return k;
}
/** The number under which entry doc/page/entry is found. */
export const entryHash = (ekey: string) => hashInt(ekey, 6);

type Place = { name: string; country?: string; lat?: string; lon?: string };
type PlaceRow = [
  pid: number,
  name: string,
  norm: string,
  country: string | null,
  lat: string | null,
  lon: string | null,
];
function placeRow(p: Place): PlaceRow {
  const row = [
    p.name,
    clean(p.name),
    p.country?.toUpperCase() ?? null,
    p.lat ?? null,
    p.lon ?? null,
  ] as const;
  return [hashInt(JSON.stringify(row), 6), ...row];
}

/** How each word of a place name sounds, so that one spelling or script finds another. */
export const placeWords = (name: string): number[][] =>
  clean(name)
    .split(" ")
    .map((w) =>
      nameKeys(w)
        .filter((k) => !k.startsWith("g:"))
        .map(keyOf),
    )
    .filter((k) => k.length);

/** People and entries are numbered inside their record. */
export const SLOTS = 65_536;

const asciiLower = (s: string) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());
const wordsOf = (name: string) => name.split(/[\s,]+/).filter(Boolean);
const soundsOf = (name: string) =>
  nameKeys(name).filter((k) => k.startsWith("s:"));

/**
 * The keys one name is found by. A word that is a known given name goes by its group, all others by sound.
 * Surname and given name together are one more key, so that "Patrick Walsh" need not read every Walsh.
 */
export function searchKeys(
  name: string,
  surname?: string | null,
): { given: string[]; other: string[]; pairs: string[] } {
  const words = wordsOf(name);
  const firsts = words.filter((w) => givenGroup(w));
  const rest = words.filter((w) => !givenGroup(w)).join(" ");
  const other = [
    ...new Set([...soundsOf(rest), ...(surname ? soundsOf(surname) : [])]),
  ];
  const given = [...new Set(firsts.map((w) => "g:" + givenGroup(w)))];
  return {
    given,
    other,
    pairs: given
      .slice(0, 3)
      .flatMap((g) => other.slice(0, 8).map((o) => `${o}|${g}`)),
  };
}

/** Everything a person is listed under in name_keys. */
export function personKeys(m: {
  name: string;
  latin?: string | null;
  surname?: string | null;
  family?: string | null;
}): number[] {
  const keys = [m.name, m.latin].flatMap((n) => {
    if (!n) return [];
    const k = searchKeys(n, m.surname);
    return [...k.given, ...k.other, ...k.pairs];
  });
  if (m.family) keys.push("f:" + m.family);
  return [...new Set(keys.map(keyOf))];
}

/** Rows for name_keys: under the country of the record, and of the person's home if that is another. */
export const keyRows = (
  keys: number[],
  country: string | null,
  home: string | null,
  year: number | null,
  mid: number,
) =>
  [...new Set([country ?? "", home ?? country ?? ""])].flatMap((c) =>
    keys.map((k) => [k, c, year ?? 0, mid] as const),
  );

/** Splits rows into JSON arrays small enough for one D1 statement. */
function chunks(rows: unknown[][], max = 60_000): string[] {
  const out: string[] = [];
  let part: string[] = [];
  let size = 0;
  for (const row of rows) {
    const json = JSON.stringify(row);
    if (size + json.length > max && part.length) {
      out.push(`[${part.join(",")}]`);
      part = [];
      size = 0;
    }
    part.push(json);
    size += json.length + 1;
  }
  if (part.length) out.push(`[${part.join(",")}]`);
  return out;
}

/** Words in a child's note or status which say that head and wife are not both the parents. */
const NOT_THEIR_CHILD =
  /step|grand|foster|adopt|earlier|previous|former|first marriage|ward|niece|nephew|styv|sonson|sondotter|dotterson|dotterdotter|foster|stief|kleinzoon|kleindochter|pleeg|enkel|pasierb|wnuk|внук|внуч|пасын|падчер/iu;

export const isoYear = (iso: unknown): number | null =>
  typeof iso === "string" && /^\d{4}/.test(iso)
    ? Number(iso.slice(0, 4))
    : null;

/** The family name to list someone by. A child written without one goes with the father. */
function familyName(p: Person, people: Person[]): string | null {
  const own = p.name?.surname ?? p.name?.patronymic;
  if (own) return clean(toLatin(own)) || null;
  const father = ["child", "son", "daughter"].includes(p.role)
    ? people.find(
        (x) =>
          ["father", "head"].includes(x.role) &&
          (x.name?.surname ?? x.name?.patronymic),
      )
    : undefined;
  if (father) return familyName(father, []);
  return (
    clean(toLatin(p.name?.latin ?? p.name?.asWritten ?? ""))
      .split(" ")
      .at(-1) || null
  );
}

/** The entries and people of a reading as rows, numbered from 0 within the record. */
function rowsOf(reading: ReadingRecord, document?: DocumentRecord) {
  const places = new Map<number, PlaceRow>();
  const place = (p?: Place) => {
    if (!p?.name) return null;
    const row = placeRow(p);
    places.set(row[0], row);
    return row[0];
  };
  const main = document?.places?.[0];
  const entries: unknown[][] = [];
  const people: unknown[][] = [];
  const keys: (readonly unknown[])[] = [];
  const families = new Map<string, [string, string]>();
  let at = 0;
  for (const entry of reading.entries) {
    const first = at;
    const ekey = mentionAddress(
      reading.document,
      reading.page,
      entry.id,
      "x",
    ).slice(0, -2);
    const year = isoYear(entry.date?.iso) ?? document?.yearTo ?? null;
    const country =
      (entry.place?.country ?? main?.country)?.toUpperCase() ?? null;
    for (const p of entry.people ?? []) {
      if (p.withheld || !p.name) continue;
      const name = p.name.asWritten;
      const surname = p.name.surname ?? null;
      const family = familyName(p, entry.people ?? []);
      const norm = clean(name);
      const home =
        (p.residence?.country ?? p.birthPlace?.country)?.toUpperCase() ?? null;
      people.push([
        at,
        at - first,
        p.role,
        p.n !== undefined && p.n >= 2 ? p.n : null,
        p.of ?? null,
        name,
        p.name.latin ?? null,
        surname,
        surname && family === asciiLower(surname) ? null : (family ?? ""),
        norm === asciiLower(name) ? null : norm,
        p.sex ?? null,
        isoYear(p.birthDate?.iso),
        p.age ?? null,
        place(p.residence),
        place(p.birthPlace),
        NOT_THEIR_CHILD.test(`${p.status ?? ""} ${p.note ?? ""}`) ? 1 : null,
        fingerprint(
          mentionAddress(reading.document, reading.page, entry.id, p.role, p.n),
        ),
      ]);
      keys.push(
        ...keyRows(
          personKeys({ name, latin: p.name.latin, surname, family }),
          country,
          home,
          year,
          at,
        ),
      );
      if (family)
        for (const c of ["", country, home])
          if (c !== null) families.set(`${c}|${family}`, [c, family]);
      at++;
    }
    entries.push([
      first,
      at - first,
      entryHash(ekey),
      ekey.slice(ekey.lastIndexOf("/") + 1),
      year,
      place(entry.place),
    ]);
    if (at === first) at++;
  }
  if (at > SLOTS) throw new Error("too many people in one reading");
  return {
    places: [...places.values()],
    entries,
    people,
    keys,
    families: [...families.values()],
  };
}

/** What is compared between two readings of the same person. */
export const signature = (p: Person) =>
  JSON.stringify([
    clean(p.name?.asWritten ?? ""),
    p.age ?? "",
    p.birthDate?.iso ?? "",
    p.deathDate?.iso ?? "",
  ]);

export const urlKey = (url: string) =>
  "u:" +
  url
    .trim()
    .replace(/^https?:\/\/(www\.)?/i, "")
    .replace(/\/+$/, "")
    .toLowerCase();

const TWINS: Record<string, string> = {
  а: "a",
  в: "b",
  с: "c",
  е: "e",
  ё: "e",
  н: "h",
  і: "i",
  к: "k",
  м: "m",
  о: "o",
  р: "p",
  т: "t",
  у: "y",
  х: "x",
};
/** The same text whether typed in Latin or in Cyrillic letters that look alike, and without spaces. */
export const lookalike = (text: string) =>
  clean(text)
    .replace(/[авсеёнікмортух]/g, (c) => TWINS[c]!)
    .replaceAll(" ", "");

export function docKeys(d: DocumentRecord): string[] {
  return [
    ...new Set([
      ...d.sources.flatMap((s) => (s.url ? [urlKey(s.url)] : [])),
      ...(d.aliases ?? []).map((a) => "a:" + clean(a)),
      "r:" + clean(d.reference),
      "f:" + clean(`${d.archive} ${d.reference}`),
      "l:" + lookalike(`${d.archive} ${d.reference}`),
    ]),
  ];
}

export const linkKey = (a: string, b: string, relation: string) =>
  relation === "parent-of"
    ? `link|${a}|${b}|${relation}`
    : `link|${[a, b].sort().join("|")}|${relation}`;

/**
 * All the statements that store one record. Every one can run twice without harm,
 * and none brings back a person who was removed as possibly alive.
 */
export function statementsFor(
  record: Rec,
  o: {
    uri: string;
    hash: string;
    addedAt: number;
    document?: DocumentRecord;
    claims?: ClaimRow[];
    author?: string;
  },
): Stmt[] {
  const type = typeOf(record);
  const session: string | null = record.session ?? null;
  const doc: string | null =
    type === "document"
      ? documentId(record.archive, record.reference)
      : type === "reading"
        ? record.document
        : null;
  const subject: string | null = record.subject ?? null;
  const json = JSON.stringify(record);

  // A record can be longer than one SQL statement may be, so its JSON is added in pieces.
  const points = Array.from(json);
  const pieces: string[] = [];
  for (let i = 0; i < points.length; i += 20_000)
    pieces.push(points.slice(i, i + 20_000).join(""));

  const out: Stmt[] = [
    [
      `INSERT OR IGNORE INTO records (uri, type, json, hash, session, added_at, undone, doc, page, subject, author, reader_kind, reader)
     SELECT ?1, ?2, ?3, ?4, ?5, ?6, EXISTS (SELECT 1 FROM records WHERE session = ?5 AND undone = 1), ?7, ?8, ?9, ?10, ?11, ?12
     WHERE NOT EXISTS (SELECT 1 FROM records WHERE hash = ?4 AND undone = 0)`,
      [
        o.uri,
        type,
        pieces[0]!,
        o.hash,
        session,
        o.addedAt,
        doc,
        type === "reading" ? record.page : null,
        subject,
        o.author ?? null,
        record.reader?.kind ?? null,
        record.reader?.name ?? null,
      ],
    ],
  ];
  let length = Array.from(pieces[0]!).length;
  for (let i = 1; i < pieces.length; i++) {
    out.push([
      `UPDATE records SET json = json || ?1 WHERE uri = ?2 AND removed = 0 AND length(json) = ?3 AND substr(json, -20) = ?4`,
      [
        pieces[i]!,
        o.uri,
        length,
        Array.from(pieces[i - 1]!)
          .slice(-20)
          .join(""),
      ],
    ]);
    length += Array.from(pieces[i]!).length;
  }
  const stored = `EXISTS (SELECT 1 FROM records WHERE uri = ?1 AND removed = 0)`;
  const insert = (table: string, columns: string, values: Param[]) =>
    out.push([
      `INSERT OR IGNORE INTO ${table} (uri, ${columns}) SELECT ?1, ${values.map((_, i) => `?${i + 2}`).join(", ")} WHERE ${stored}`,
      [o.uri, ...values],
    ]);
  const insertKeys = (table: string, keys: string[], extra?: string) => {
    for (const chunk of chunks(keys.map((k) => [k]))) {
      out.push([
        `INSERT OR IGNORE INTO ${table} (key, uri${extra ? ", doc" : ""}) SELECT value ->> 0, ?1${extra ? ", ?3" : ""} FROM json_each(?2) WHERE ${stored}`,
        extra ? [o.uri, chunk, extra] : [o.uri, chunk],
      ]);
    }
  };

  const insertPlaces = (rows: PlaceRow[]) => {
    for (const chunk of chunks(rows)) {
      out.push([
        `INSERT OR IGNORE INTO places (pid, name, norm, country, lat, lon) SELECT ${Array.from({ length: 6 }, (_, i) => `value ->> ${i}`).join(", ")} FROM json_each(?1)`,
        [chunk],
      ]);
    }
    for (const chunk of chunks(
      rows.flatMap((r) =>
        [...new Set(placeWords(r[1]).flat())].map((k) => [k, r[0]]),
      ),
    )) {
      out.push([
        `INSERT OR IGNORE INTO place_keys (key, pid) SELECT value ->> 0, value ->> 1 FROM json_each(?1)`,
        [chunk],
      ]);
    }
  };

  if (type === "document") {
    const d = record as unknown as DocumentRecord;
    const main = d.places?.[0];
    insert(
      "docs",
      "doc, pages, year_from, year_to, place, place_norm, country, lat, lon, wikidata",
      [
        doc,
        d.pages ?? null,
        d.yearFrom ?? null,
        d.yearTo ?? null,
        main?.name ?? null,
        main ? clean(main.name) : null,
        main?.country?.toUpperCase() ?? null,
        main?.lat ?? null,
        main?.lon ?? null,
        main?.wikidata ?? null,
      ],
    );
    const places = (d.places ?? []).map(placeRow);
    if (places.length) {
      insertPlaces(places);
      out.push([
        `INSERT OR IGNORE INTO doc_places (pid, doc) SELECT value, ?2 FROM json_each(?3) WHERE ${stored}`,
        [o.uri, doc, JSON.stringify(places.map((p) => p[0]))],
      ]);
      out.push([
        `INSERT OR IGNORE INTO doc_main (doc, pid) SELECT ?2, ?3 WHERE ${stored}`,
        [o.uri, doc, places[0]![0]],
      ]);
    }
    insertKeys("doc_keys", docKeys(d), doc!);
  } else if (type === "reading") {
    const rows = rowsOf(record as unknown as ReadingRecord, o.document);
    insertPlaces(rows.places);
    const mine = `FROM json_each(?2) JOIN records r ON r.uri = ?1 AND r.removed = 0`;
    const cols = (from: number, to: number) =>
      Array.from(
        { length: to - from + 1 },
        (_, i) => `value ->> ${from + i}`,
      ).join(", ");
    for (const chunk of chunks(rows.entries)) {
      out.push([
        `INSERT OR IGNORE INTO entries (eid, n, k, entry, year, pid) SELECT r.id * ${SLOTS} + (value ->> 0), ${cols(1, 5)} ${mine}`,
        [o.uri, chunk],
      ]);
    }
    for (const chunk of chunks(rows.people)) {
      out.push([
        `INSERT OR IGNORE INTO people (mid, pos, role, n, rel_of, name, latin, surname, family, norm, sex, born, age, residence, birth, step)
         SELECT r.id * ${SLOTS} + (value ->> 0), ${cols(1, 15)} ${mine} WHERE value ->> 16 NOT IN (SELECT fp FROM suppressed)`,
        [o.uri, chunk],
      ]);
    }
    for (const chunk of chunks(rows.keys as unknown[][])) {
      out.push([
        `INSERT OR IGNORE INTO name_keys (key, country, year, mid) SELECT ${cols(0, 2)}, r.id * ${SLOTS} + (value ->> 3) ${mine}
         WHERE EXISTS (SELECT 1 FROM people WHERE mid = r.id * ${SLOTS} + (value ->> 3))`,
        [o.uri, chunk],
      ]);
    }
    for (const chunk of chunks(rows.families)) {
      out.push([
        `INSERT OR IGNORE INTO families (country, family) SELECT value ->> 0, value ->> 1 FROM json_each(?2) WHERE ${stored}`,
        [o.uri, chunk],
      ]);
    }
    const texts = (record as unknown as ReadingRecord).entries.flatMap(
      (entry) => {
        if (!entry.text) return [];
        const ekey = mentionAddress(
          record.document,
          record.page,
          entry.id,
          "x",
        ).slice(0, -2);
        const place = entry.place ?? o.document?.places?.[0];
        return [
          [
            ekey,
            isoYear(entry.date?.iso) ?? o.document?.yearTo ?? null,
            entry.place ? placeRow(entry.place)[0] : null,
            place?.country?.toUpperCase() ?? null,
            entry.text,
            entry.text.toLowerCase(),
            fingerprint(ekey),
          ],
        ];
      },
    );
    for (const chunk of chunks(texts)) {
      out.push([
        `INSERT OR IGNORE INTO texts (uri, doc, session, undone, added_at, ekey, year, pid, country, body, lower)
         SELECT ?1, ?2, ?3, EXISTS (SELECT 1 FROM records WHERE session = ?3 AND undone = 1), ?4,
                value ->> 0, value ->> 1, value ->> 2, value ->> 3, value ->> 4, value ->> 5
         FROM json_each(?5) WHERE ${stored} AND value ->> 6 NOT IN (SELECT fp FROM suppressed)`,
        [o.uri, record.document, session, o.addedAt, chunk],
      ]);
    }
  } else if (type === "link") {
    insert("links", "a, b, relation, certainty", [
      record.a,
      record.b,
      record.relation,
      record.certainty ?? null,
    ]);
  } else if (type === "emptySearch") {
    insert("empties", "year_from, year_to", [
      record.yearFrom ?? o.document?.yearFrom ?? null,
      record.yearTo ?? o.document?.yearTo ?? null,
    ]);
    insertKeys("empty_keys", [
      ...new Set((record.names as string[]).flatMap(nameKeys)),
    ]);
  }
  for (const chunk of chunks(
    (o.claims ?? []).map((c) => [c.key, c.rejected ? 1 : 0]),
  )) {
    out.push([
      `INSERT OR IGNORE INTO claims (key, verdict, rejected) SELECT value ->> 0, ?1, value ->> 1 FROM json_each(?2) WHERE ${stored}`,
      [o.uri, chunk],
    ]);
  }
  return out;
}

export const NAME_FIELDS = ["", "name", "given", "surname", "patronymic"];

/**
 * What a verdict rejects, or what a person confirms, as keys that also match later repeats.
 * `found` holds the mentions under the subject, `target` the record it names.
 */
export function claimsOf(
  verdict: Rec,
  found: { address: string; norm: string }[],
  target?: Rec,
): ClaimRow[] {
  const rejected = verdict.decision === "reject";
  if (
    !rejected &&
    !(verdict.decision === "confirm" && verdict.by?.kind === "person")
  )
    return [];
  if (!NAME_FIELDS.includes(verdict.field ?? "")) return [];
  const keys = found.map((m) => `${m.address}|${m.norm}`);
  if (verdict.subject.startsWith("at://")) {
    if (verdict.reason === "duplicate") keys.length = 0;
    keys.push(`rec|${verdict.subject}`);
    if (target && typeOf(target) === "link")
      keys.push(linkKey(target.a, target.b, target.relation));
  } else if (!found.length || verdict.subject.split("/").length < 4) {
    // An entry, page or document may hold text without people.
    keys.push(`${verdict.subject}|*`);
  }
  return [...new Set(keys)].map((key) => ({ key, rejected }));
}
