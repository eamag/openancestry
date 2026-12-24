/** Record types and rules. See docs/records.md; lexicons/ is the exact definition. */
import { createHash } from "node:crypto";
import { Lexicons, type LexiconDoc } from "@atproto/lexicon";
import comment from "../../lexicons/org/openancestry/comment.json";
import defs from "../../lexicons/org/openancestry/defs.json";
import documentLex from "../../lexicons/org/openancestry/document.json";
import emptySearch from "../../lexicons/org/openancestry/emptySearch.json";
import link from "../../lexicons/org/openancestry/link.json";
import reading from "../../lexicons/org/openancestry/reading.json";
import verdict from "../../lexicons/org/openancestry/verdict.json";

export const NS = "org.openancestry";

type Place = {
  name: string;
  country?: string;
  lat?: string;
  lon?: string;
  wikidata?: string;
};
type DateValue = {
  asWritten?: string;
  iso?: string;
  calendar?: string;
  approx?: boolean;
};
type Name = {
  asWritten: string;
  given?: string;
  patronymic?: string;
  surname?: string;
  latin?: string;
};
type Doubt = { field: string; other: string[]; note?: string };
type Maker = { kind: string; name?: string };
type Source = {
  url?: string;
  where?: string;
  kind?: string;
  rights?: string;
  access?: string;
};
export type Person = {
  role: string;
  n?: number;
  of?: string;
  name?: Name;
  withheld?: boolean;
  sex?: string;
  age?: string;
  birthDate?: DateValue;
  birthPlace?: Place;
  deathDate?: DateValue;
  residence?: Place;
  status?: string;
  note?: string;
  doubts?: Doubt[];
};
type Entry = {
  id: string;
  kind: string;
  date?: DateValue;
  place?: Place;
  url?: string;
  note?: string;
  text?: string;
  people?: Person[];
};
type Base<T extends string> = {
  $type: `org.openancestry.${T}`;
  session?: string;
  createdAt: string;
};

export type DocumentRecord = Base<"document"> & {
  title: string;
  archive: string;
  reference: string;
  sources: Source[];
  aliases?: string[];
  kind?: string;
  recordKinds?: string[];
  yearFrom?: number;
  yearTo?: number;
  places?: Place[];
  languages?: string[];
  pages?: number;
};
export type ReadingRecord = Base<"reading"> & {
  document: string;
  page: number;
  entries: Entry[];
  reader: Maker;
  pageLabel?: string;
  image?: string;
  complete?: boolean;
  note?: string;
};
export type LinkRecord = Base<"link"> & {
  a: string;
  b: string;
  relation: string;
  because: string;
  certainty?: string;
  evidence?: string[];
  by?: Maker;
};
export type EmptySearchRecord = Base<"emptySearch"> & {
  where: string;
  names: string[];
  yearFrom?: number;
  yearTo?: number;
  born?: number;
  died?: boolean;
  pages?: string;
  place?: Place;
  method?: string;
  by?: Maker;
};
export type VerdictRecord = Base<"verdict"> & {
  subject: string;
  decision: string;
  field?: string;
  reason?: string;
  value?: string;
  checkedScan?: boolean;
  note?: string;
  by?: Maker;
};
export type CommentRecord = Base<"comment"> & {
  subject: string;
  text: string;
  replyTo?: { uri: string; cid: string };
  byAgent?: boolean;
};

// ---- Addresses ----

export function clean(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}/]+/gu, " ")
    .trim();
}

function base32(bytes: Uint8Array): string {
  const bits = Array.from(bytes, (b) => b.toString(2).padStart(8, "0")).join(
    "",
  );
  return bits
    .match(/.{1,5}/g)!
    .map(
      (c) => "abcdefghijklmnopqrstuvwxyz234567"[parseInt(c.padEnd(5, "0"), 2)],
    )
    .join("");
}

export function documentId(archive: string, reference: string): string {
  const hash = createHash("sha256")
    .update(`${clean(archive)}|${clean(reference)}`)
    .digest();
  return "d" + base32(hash).slice(0, 10);
}

const entryKey = (id: string) => clean(id).replace(/[ /]/g, "-");
const DOC_ID = /^d[a-z2-7]{10}$/;
const ROLE = /^[^/.\s]+$/;

export function mentionAddress(
  docId: string,
  page: number,
  entryId: string,
  role: string,
  n?: number,
): string {
  return `${docId}/${page}/${entryKey(entryId)}/${role}${n !== undefined && n >= 2 ? `.${n}` : ""}`;
}

export function parseAddress(address: string): {
  docId: string;
  page?: number;
  entry?: string;
  role?: string;
  n?: number;
} | null {
  const parts = address.split("/");
  const [docId = "", page, entry, last] = parts;
  if (parts.length > 4 || !DOC_ID.test(docId)) return null;
  if (page === undefined) return { docId };
  if (!/^(0|[1-9]\d*)$/.test(page)) return null;
  if (entry === undefined) return { docId, page: Number(page) };
  // Only the cleaned form of an entry ID is an address ("-" stands for a space).
  if (!entry || entryKey(entry.replaceAll("-", " ")) !== entry) return null;
  if (last === undefined) return { docId, page: Number(page), entry };
  const [role = "", n, extra] = last.split(".");
  if (!ROLE.test(role) || extra !== undefined) return null;
  if (n === undefined) return { docId, page: Number(page), entry, role };
  if (!/^([2-9]|[1-9]\d+)$/.test(n)) return null;
  return { docId, page: Number(page), entry, role, n: Number(n) };
}

// ---- People who may be alive ----

/** People born, or named in anything else, at least this many years ago may be shown. */
const BORN_YEARS = 60;
const OTHER_YEARS = 60;

const thisDay = () => new Date().toISOString().slice(0, 10);

/** The date in iso form if it has at least a year. */
function isoDate(date: DateValue | undefined): string | undefined {
  const iso = date?.iso ?? "";
  return /^\d{4}(-\d\d){0,2}$/.test(iso) ? iso : undefined;
}

/** True if at least so many years have passed, to the day. A date without day or month counts as the last day it can mean. */
function longAgo(iso: string, years: number, today: string): boolean {
  const last =
    iso.length === 4 ? `${iso}-12-31` : iso.length === 7 ? `${iso}-31` : iso;
  return (
    last <=
    String(Number(today.slice(0, 4)) - years).padStart(4, "0") + today.slice(4)
  );
}

function isoYear(date: DateValue | undefined): number | undefined {
  const m = /^(\d{4})(-\d\d){0,2}$/.exec(date?.iso ?? "");
  return m ? Number(m[1]) : undefined;
}

/** Turns digits of any script into 0-9. Unicode digits come in runs of ten starting at zero. */
function asciiDigits(text: string): string {
  return text.replace(/\p{Nd}/gu, (d) => {
    const cp = d.codePointAt(0)!;
    let start = cp;
    while (/\p{Nd}/u.test(String.fromCodePoint(start - 1))) start--;
    return String((cp - start) % 10);
  });
}

const YEARS =
  /(\d+)\s*(?:(?:years?|yrs?|y|ans?|años?|anos?|anni|anno|jahre?|j|jaar|år|lat|lata|l|rok|roku|let|лет|года?|л|г|років|роки|рік|שנה|سنة|عام)(?!\p{L})|歳|才|岁|세|살)/u;
const PLAIN = /^(?:(?:about|abt|circa|ca|c|approx)\.?\s*|~\s*)?(\d+)\s*\??$/;
const BABY =
  /infant|month|week|day|hour|mois|jour|monat|woche|tag|mes|dni|мес|нед|дн|ден|ヶ月|か月|个月/u;

/**
 * Age in whole years. Errs young, because that only ever hides more: an age with a number
 * we don't understand (months, days, an unknown unit) counts as 0.
 */
function ageYears(age: string): number | undefined {
  const text = asciiDigits(age.normalize("NFKC").toLowerCase()).trim();
  if (!/\d/.test(text)) return BABY.test(text) ? 0 : undefined;
  const whole = text.replace(/\d+\s*[/⁄]\s*\d+/g, " ").trim(); // "3/12" is three months
  const m = YEARS.exec(whole) ?? PLAIN.exec(whole);
  return m ? Number(m[1]) : 0;
}

export function mayBeAlive(
  person: Person,
  entry: Entry,
  documentYearTo: number | undefined,
  today = thisDay(),
): boolean {
  if (
    person.role === "deceased" ||
    person.deathDate?.iso ||
    person.deathDate?.asWritten
  )
    return false;
  const date =
    isoDate(entry.date) ??
    (documentYearTo === undefined ? undefined : String(documentYearTo));
  let born = isoDate(person.birthDate);
  if (born === undefined && date !== undefined) {
    const age = person.age === undefined ? undefined : ageYears(person.age);
    if (age !== undefined)
      born = String(Number(date.slice(0, 4)) - age).padStart(4, "0");
    else if (
      ["child", "son", "daughter"].includes(person.role) &&
      ["birth", "baptism"].includes(entry.kind)
    )
      born = date;
  }
  if (born !== undefined) return !longAgo(born, BORN_YEARS, today);
  return date === undefined || !longAgo(date, OTHER_YEARS, today);
}

const WITHHELD_KEYS = new Set(["role", "n", "withheld"]);

export function hideLiving(
  reading: ReadingRecord,
  documentYearTo: number | undefined,
  today = thisDay(),
): ReadingRecord {
  const copy = structuredClone(reading);
  for (const entry of copy.entries) {
    let hidden = false;
    entry.people = entry.people?.map((p) => {
      if (!p.withheld && !mayBeAlive(p, entry, documentYearTo, today)) return p;
      hidden = true;
      return {
        role: p.role,
        ...(p.n !== undefined && { n: p.n }),
        withheld: true,
      };
    });
    if (hidden) {
      delete entry.note;
      delete entry.text;
    }
  }
  return copy;
}

// ---- Validation ----

const strongRef = {
  lexicon: 1,
  id: "com.atproto.repo.strongRef",
  defs: {
    main: {
      type: "object",
      required: ["uri", "cid"],
      properties: {
        uri: { type: "string", format: "at-uri" },
        cid: { type: "string", format: "cid" },
      },
    },
  },
};
const lexicons = new Lexicons([
  comment,
  defs,
  documentLex,
  emptySearch,
  link,
  reading,
  verdict,
  strongRef,
] as unknown as LexiconDoc[]);
const TYPES = [
  "document",
  "reading",
  "link",
  "emptySearch",
  "verdict",
  "comment",
].map((t) => `${NS}.${t}`);

const SSN =
  /(?<!\p{Nd})\p{Nd}{3}([\p{Pd}\u2212 .])\p{Nd}{2}\1\p{Nd}{4}(?!\p{Nd})/u;
const LABELLED_SSN =
  /(?<!\p{L})(?:ssn|ss ?no|social security(?: number| no)?)\W{0,5}\p{Nd}{9}(?!\p{Nd})/iu;
const NINE_DIGITS = /(?<!\p{Nd})\p{Nd}{9}(?!\p{Nd})/u;

/** Finds identity numbers in every string. Bare nine digits count only in social-security entries. */
function findSsn(
  value: unknown,
  path: string,
  strict: boolean,
  errors: string[],
): void {
  if (typeof value === "string" || typeof value === "number") {
    const text = String(value).normalize("NFKC");
    if (
      SSN.test(text) ||
      LABELLED_SSN.test(text) ||
      (strict && NINE_DIGITS.test(text))
    ) {
      errors.push(
        `${path} holds what looks like a US Social Security number. Delete the number. If it is the entry ID, use the line number instead.`,
      );
    }
  } else if (value && typeof value === "object") {
    const inSsnEntry =
      strict || (value as { kind?: unknown }).kind === "social-security";
    for (const [key, child] of Object.entries(value)) {
      findSsn(
        child,
        Array.isArray(value)
          ? `${path}[${key}]`
          : path
            ? `${path}.${key}`
            : key,
        inSsnEntry,
        errors,
      );
    }
  }
}

function pointsHere(address: string): boolean {
  const text = address.trim().toLowerCase();
  if (text.startsWith("at://")) return text.includes(NS);
  try {
    const host = new URL(
      text.includes("://") ? text : `https://${text}`,
    ).hostname.replace(/\.+$/, "");
    return host === "openancestry.org" || host.endsWith(".openancestry.org");
  } catch {
    return false;
  }
}

/** A name which only says that the person is unknown: dashes, question marks, N.N. and the like. */
export function saysUnknown(name: string): boolean {
  const letters = name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}]+/gu, "");
  return /^((nn)*|unknown|unbekannt|onbekend|okän[dt]|ukjent|ukendt|nieznan[ya]|inconnue?|неизвест(ен|на|но|ный|ная)|невідом(ий|а|о))$/u.test(
    letters,
  );
}

/** Dates that cannot be true, usually a two-digit year read in the wrong century. */
function checkTimes(
  p: Person,
  entry: Entry,
  yearTo: number | undefined,
  where: string,
  errors: string[],
): void {
  const born = isoYear(p.birthDate);
  if (born === undefined) return;
  const died = isoYear(p.deathDate);
  const at = ["household", "land", "court", "other"].includes(entry.kind)
    ? undefined
    : isoYear(entry.date);
  const fix = "Check the century: old books often write only two digits.";
  if (died !== undefined && born > died)
    errors.push(`${where} is born after their own death. ${fix}`);
  else if (at !== undefined && born > at)
    errors.push(`${where} is born after the date of this entry. ${fix}`);
  else if (yearTo !== undefined && born > yearTo)
    errors.push(`${where} is born after the document ends. ${fix}`);
  else if ((died ?? at ?? born) - born > 115)
    errors.push(`${where} would be over 115 years old. ${fix}`);
}

function checkReading(
  r: ReadingRecord,
  yearTo: number | undefined,
  today: string,
  errors: string[],
): void {
  if (!DOC_ID.test(r.document)) {
    errors.push(
      "document is not a document ID. Use documentId(archive, reference): the letter d and 10 characters.",
    );
  }
  if (!r.entries.length && !r.note)
    errors.push(
      "entries is empty. If there is nothing to read on the page, say in note what it is, such as cover, blank or test chart.",
    );
  if (r.entries.length && r.note !== undefined)
    errors.push(
      "note is only for a page without entries. Put it into the note of an entry.",
    );
  const seen = new Map<string, string>();
  r.entries.forEach((entry, i) => {
    const at = `entries[${i}]`;
    if (!entryKey(entry.id))
      errors.push(
        `${at}.id has no letters or digits. Use the entry number as written, or the line number.`,
      );
    let hidden = false;
    const people = entry.people ?? [];
    if (!people.length) {
      const date =
        isoDate(entry.date) ??
        (yearTo === undefined ? undefined : String(yearTo));
      if (!entry.text) errors.push(`${at} needs people, text, or both.`);
      else if (date === undefined || !longAgo(date, BORN_YEARS, today)) {
        errors.push(
          `${at}.text may name people who are alive. Split the entry into people so the rules can be checked, or give an entry date at least 60 years ago.`,
        );
      }
    }
    people.forEach((p, j) => {
      const where = `${at}.people[${j}]`;
      if (!ROLE.test(p.role))
        errors.push(
          `${where}.role must be one word without "/" or ".". Pick a role from the lexicon, or "other".`,
        );
      const extra = Object.keys(p).filter(
        (k) =>
          !WITHHELD_KEYS.has(k) &&
          (p as Record<string, unknown>)[k] !== undefined,
      );
      if (p.withheld) hidden = true;
      if (extra.length && p.withheld) {
        errors.push(
          `${where} is withheld but still has other fields. Keep only role, n and withheld: true.`,
        );
      } else if (extra.length && mayBeAlive(p, entry, yearTo, today)) {
        errors.push(
          `${where} may be alive, so nothing about them can be published. Keep only role, n and withheld: true (hideLiving does this). ` +
            `If the source shows they have died or were born long ago, add deathDate, birthDate or the entry date in iso form, or give the document's yearTo.`,
        );
      }
      if (p.name && saysUnknown(p.name.asWritten)) {
        errors.push(
          `${where}.name only says that the person is unknown. Leave out name, and keep the role and what else the entry says.`,
        );
      }
      checkTimes(p, entry, yearTo, where, errors);
      const address = mentionAddress(r.document, r.page, entry.id, p.role, p.n);
      const first = seen.get(address);
      if (first)
        errors.push(
          `${where} has the same address as ${first}. Number repeated roles with n: 1, 2, 3, or give the entries different ids.`,
        );
      else seen.set(address, where);
    });
    const keyOf = (p: Person) => (p.n && p.n > 1 ? `${p.role}.${p.n}` : p.role);
    const keys = new Set(people.map(keyOf));
    people.forEach((p, j) => {
      if (p.of !== undefined && (!keys.has(p.of) || p.of === keyOf(p))) {
        errors.push(
          `${at}.people[${j}].of must name someone else in the same entry by role, for example "groom" or "son.2".`,
        );
      }
    });
    for (const field of ["note", "text"] as const) {
      if (hidden && entry[field] !== undefined)
        errors.push(
          `${at}.${field} must be removed because someone in this entry is withheld.`,
        );
    }
  });
}

function checkLink(l: LinkRecord, errors: string[]): void {
  for (const side of ["a", "b"] as const) {
    if (!parseAddress(l[side])?.role) {
      errors.push(
        `${side} is not a mention address. Write documentId/page/entry/role, adding .2, .3 for repeated roles (never .1).`,
      );
    }
  }
  if (l.a === l.b)
    errors.push(
      "a and b are the same mention. A link must join two different mentions.",
    );
  l.evidence?.forEach((e, i) => {
    if (pointsHere(e))
      errors.push(
        `evidence[${i}] points at this project, which is not evidence. Use a mention address or the web address of the original source.`,
      );
  });
}

function checkEmptySearch(
  r: EmptySearchRecord,
  documentYearTo: number | undefined,
  today: string,
  errors: string[],
): void {
  if (
    !DOC_ID.test(r.where) &&
    (r.yearFrom === undefined || r.yearTo === undefined)
  ) {
    errors.push(
      "yearFrom and yearTo are needed when where is not a document ID, otherwise nobody can tell what was searched.",
    );
  }
  const last = r.yearTo ?? documentYearTo;
  const old =
    r.born !== undefined
      ? longAgo(String(r.born), BORN_YEARS, today)
      : last !== undefined && longAgo(String(last), OTHER_YEARS, today);
  if (!r.died && !old) {
    errors.push(
      "The person searched for may be alive, so this search can't be published. If you know better, give born, or died: true.",
    );
  }
}

export function validateRecord(
  record: unknown,
  ctx: { document?: DocumentRecord; today?: string } = {},
): { ok: true } | { ok: false; errors: string[] } {
  const type = (record as { $type?: unknown } | null)?.$type;
  if (typeof type !== "string" || !TYPES.includes(type)) {
    return {
      ok: false,
      errors: [
        `$type is missing or unknown. Set it to one of: ${TYPES.join(", ")}.`,
      ],
    };
  }
  const errors: string[] = [];
  findSsn(record, "", false, errors);
  try {
    lexicons.assertValidRecord(type, record);
  } catch (e) {
    errors.push(
      `Wrong shape: ${(e as Error).message}. Fix that field; see lexicons/org/openancestry/ (${type.slice(NS.length + 1)}.json and defs.json).`,
    );
    return { ok: false, errors };
  }
  const r = record as
    | DocumentRecord
    | ReadingRecord
    | LinkRecord
    | EmptySearchRecord
    | VerdictRecord
    | CommentRecord;
  if ("yearFrom" in r && "yearTo" in r && r.yearFrom! > r.yearTo!) {
    errors.push(
      "yearFrom is later than yearTo. Swap them or correct the wrong one.",
    );
  }
  if (r.$type === "org.openancestry.document") {
    r.sources.forEach((s, i) => {
      if (!s.url && !s.where)
        errors.push(`sources[${i}] needs url, or where if it is not online.`);
      if (s.url && pointsHere(s.url))
        errors.push(
          `sources[${i}].url points at this project, which is not a source. Give the address of the archive or site that holds the original.`,
        );
    });
  } else if (r.$type === "org.openancestry.reading") {
    checkReading(r, ctx.document?.yearTo, ctx.today ?? thisDay(), errors);
  } else if (r.$type === "org.openancestry.link") {
    checkLink(r, errors);
  } else if (r.$type === "org.openancestry.emptySearch") {
    checkEmptySearch(r, ctx.document?.yearTo, ctx.today ?? thisDay(), errors);
  }
  return errors.length ? { ok: false, errors } : { ok: true };
}
