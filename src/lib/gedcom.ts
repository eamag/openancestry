/**
 * Browser- and Worker-safe GEDCOM 5.5 / 5.5.1 / 7.0 parser and converter to OpenAncestry records.
 * Zero dependencies; mirrors the 60-year living-person and SSN rules in docs/records.md and records.ts.
 */
import type {
  DocumentRecord,
  LinkRecord,
  Person,
  ReadingRecord,
} from "./records.ts";

// ---- Shared pure helpers (kept in sync with src/lib/records.ts) ----

const BORN_YEARS = 60;
const OTHER_YEARS = 60;
const ENTRIES_PER_READING = 150;
const MAX_BATCH_RECORDS = 50;
const MAX_BATCH_BYTES = 350_000;
const MAX_BATCH_QUERIES = 700;

const SSN =
  /(?<!\p{Nd})\p{Nd}{3}([\p{Pd}\u2212 .])\p{Nd}{2}\1\p{Nd}{4}(?!\p{Nd})/gu;
const LABELLED_SSN =
  /(?<!\p{L})(?:ssn|ss ?no|social security(?: number| no)?)\W{0,5}\p{Nd}{9}(?!\p{Nd})/giu;

const PRIVATE_TAGS = new Set([
  "SSN",
  "IDNO",
  "_UID",
  "AFN",
  "ADDR",
  "PHON",
  "EMAIL",
  "FAX",
  "NOTE",
  "OBJE",
]);

const MONTHS: Record<string, string> = {
  JAN: "01",
  FEB: "02",
  MAR: "03",
  APR: "04",
  MAY: "05",
  JUN: "06",
  JUL: "07",
  AUG: "08",
  SEP: "09",
  OCT: "10",
  NOV: "11",
  DEC: "12",
};

const CALENDARS: Record<string, string> = {
  GREGORIAN: "gregorian",
  JULIAN: "julian",
  "FRENCH R": "french-republican",
  HEBREW: "hebrew",
  HIJRI: "islamic",
};

export function cleanText(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}/]+/gu, " ")
    .trim();
}

function entryKey(id: string): string {
  return cleanText(id)
    .replace(/[ /]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function cut(text: string, max: number): string {
  const chars = [...text.trim()];
  return chars.length > max ? chars.slice(0, max).join("") : chars.join("");
}

function scrubSsn(text: string, stats: { redactedSsns: number }): string {
  let out = text.replace(SSN, () => {
    stats.redactedSsns++;
    return "[redacted]";
  });
  out = out.replace(LABELLED_SSN, () => {
    stats.redactedSsns++;
    return "[redacted]";
  });
  return out;
}

function oneLine(text: string, max: number, stats: { redactedSsns: number }) {
  const cleaned = text
    .replace(/[\p{Cc}\u2028\u2029\u202a-\u202e\u2066-\u2069]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cut(scrubSsn(cleaned, stats), max);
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

async function sha256(text: string): Promise<Uint8Array> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return new Uint8Array(digest);
}

export async function documentIdAsync(
  archive: string,
  reference: string,
): Promise<string> {
  return (
    "d" +
    base32(await sha256(`${cleanText(archive)}|${cleanText(reference)}`)).slice(
      0,
      10,
    )
  );
}

export async function shortFileHash(text: string): Promise<string> {
  return base32(await sha256(text)).slice(0, 8);
}

export function slugify(text: string): string {
  return (
    text
      .replace(/\.[^.]+$/, "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "tree"
  );
}

function mentionAddress(
  docId: string,
  page: number,
  entryId: string,
  role: string,
  n?: number,
): string {
  return `${docId}/${page}/${entryKey(entryId)}/${role}${n !== undefined && n >= 2 ? `.${n}` : ""}`;
}

function saysUnknown(name: string): boolean {
  const letters = name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}]+/gu, "");
  return /^((nn)*|unknown|unbekannt|onbekend|okän[dt]|ukjent|ukendt|nieznan[ya]|inconnue?|неизвест(ен|на|но|ный|ная)|невідом(ий|а|о))$/u.test(
    letters,
  );
}

function saysLiving(name: string): boolean {
  const letters = name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}]+/gu, "");
  return /^(living|private|confidential|redacted|hidden|stillliving|levande|живой|живая)$/u.test(
    letters,
  );
}

function longAgo(iso: string, years: number, today: string): boolean {
  const last =
    iso.length === 4 ? `${iso}-12-31` : iso.length === 7 ? `${iso}-31` : iso;
  return (
    last <=
    String(Number(today.slice(0, 4)) - years).padStart(4, "0") + today.slice(4)
  );
}

function isIsoDate(iso: string | undefined): iso is string {
  return !!iso && /^\d{4}(-\d\d){0,2}$/.test(iso);
}

function isoYear(iso: string | undefined): number | undefined {
  const m = iso ? /^(\d{4})(?:-\d\d){0,2}$/.exec(iso) : null;
  return m ? Number(m[1]) : undefined;
}

function pointsHere(address: string): boolean {
  const text = address.trim().toLowerCase();
  if (text.startsWith("at://")) return text.includes("org.openancestry");
  try {
    const host = new URL(
      text.includes("://") ? text : `https://${text}`,
    ).hostname.replace(/\.+$/, "");
    return host === "openancestry.org" || host.endsWith(".openancestry.org");
  } catch {
    return false;
  }
}

export function isValidSourceUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:")
      return "Source URL must start with http:// or https://.";
    if (pointsHere(trimmed))
      return "Source URL must point to an external archive or page, not OpenAncestry itself.";
    if (SSN.test(trimmed) || LABELLED_SSN.test(trimmed))
      return "Source URL appears to contain an identity number.";
    return null;
  } catch {
    return "Source URL is not a valid web address.";
  }
}

// ---- Low-level GEDCOM tree parser ----

type GedNode = {
  level: number;
  xref?: string;
  tag: string;
  value: string;
  children: GedNode[];
};

export type GedDate = {
  asWritten: string;
  iso?: string;
  calendar?: string;
  approx?: boolean;
};

export type GedEvent = {
  date?: GedDate;
  place?: string;
  sources: string[];
};

export type GedPerson = {
  xref: string;
  rawName?: string;
  given?: string;
  surname?: string;
  sex?: "m" | "f" | "u";
  birth?: GedEvent;
  death?: GedEvent;
  diedFlag: boolean;
  buriedFlag: boolean;
  occupation?: string;
  famc: string[];
  fams: string[];
  sources: string[];
  livingMarker: boolean;
};

export type GedFamily = {
  xref: string;
  husb: string[];
  wife: string[];
  chil: string[];
  marr?: GedEvent;
  sources: string[];
  restricted: boolean;
};

export type GedSource = {
  xref: string;
  title?: string;
  url?: string;
};

export type ParsedGedcom = {
  version?: string;
  charset?: string;
  generator?: string;
  individuals: Map<string, GedPerson>;
  families: Map<string, GedFamily>;
  sources: Map<string, GedSource>;
  warnings: string[];
  lineCount: number;
};

const LINE_RE = /^\s*(\d+)\s+(?:@([^@]+)@\s+)?([A-Za-z0-9_]+)(?:\s(.*))?$/;

export function parseGedcomDate(raw: string): GedDate | undefined {
  const trimmed = raw.replace(/\s+/g, " ").trim();
  if (!trimmed) return undefined;
  let rest = trimmed;
  let calendar: string | undefined;
  const cal = /^@#D([^@]+)@\s*/i.exec(rest);
  if (cal) {
    const key = cal[1]!.trim().toUpperCase();
    calendar = CALENDARS[key];
    rest = rest.slice(cal[0].length).trim();
  }
  let approx = false;
  if (/^(?:ABT|EST|CAL|ABOUT|CIRCA|CA)\.?\s+/i.test(rest)) {
    approx = true;
    rest = rest.replace(/^(?:ABT|EST|CAL|ABOUT|CIRCA|CA)\.?\s+/i, "").trim();
  }
  let iso: string | undefined;
  // Exact/approx single dates only: BEF/AFT/BET/FROM-TO keep asWritten without inventing an iso date.
  const full = /^(\d{1,2})\s+([A-Z]{3})\.?\s+(\d{3,4})$/i.exec(rest);
  const monYear = /^([A-Z]{3})\.?\s+(\d{3,4})$/i.exec(rest);
  const yearOnly = /^(\d{4})$/.exec(rest);
  if (full) {
    const day = Number(full[1]);
    const month = MONTHS[full[2]!.toUpperCase()];
    const year = Number(full[3]);
    if (month && day >= 1 && day <= 31 && year >= 1000 && year <= 2100) {
      const check = new Date(Date.UTC(year, Number(month) - 1, day));
      if (check.getUTCMonth() === Number(month) - 1) {
        iso = `${String(year).padStart(4, "0")}-${month}-${String(day).padStart(2, "0")}`;
      }
    }
  } else if (monYear) {
    const month = MONTHS[monYear[1]!.toUpperCase()];
    const year = Number(monYear[2]);
    if (month && year >= 1000 && year <= 2100) {
      iso = `${String(year).padStart(4, "0")}-${month}`;
    }
  } else if (yearOnly) {
    const year = Number(yearOnly[1]);
    if (year >= 1000 && year <= 2100) iso = yearOnly[1];
  }
  // Non-Gregorian dates keep their written form without pretending to be Gregorian iso.
  if (calendar && calendar !== "gregorian") iso = undefined;
  return {
    asWritten: cut(trimmed, 100),
    ...(iso && { iso }),
    ...(calendar && { calendar }),
    ...(approx && { approx: true }),
  };
}

function parseName(raw: string): {
  asWritten?: string;
  given?: string;
  surname?: string;
  livingMarker: boolean;
} {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (!cleaned) return { livingMarker: false };
  const slash = /^(.*?)\/([^/]*)\/(.*)$/.exec(cleaned);
  let given: string | undefined;
  let surname: string | undefined;
  let full = cleaned;
  if (slash) {
    const pre = slash[1]!.trim();
    const sur = slash[2]!.trim();
    const post = slash[3]!.trim();
    given = pre || undefined;
    surname = sur || undefined;
    full = [pre, sur, post].filter(Boolean).join(" ").trim();
  }
  const livingMarker =
    saysLiving(full) ||
    (!!given && saysLiving(given)) ||
    (!!surname && saysLiving(surname));
  if (livingMarker) return { livingMarker: true };
  if (
    !full ||
    saysUnknown(full) ||
    (slash &&
      (!given || saysUnknown(given)) &&
      (!surname || saysUnknown(surname)) &&
      (!slash[3]!.trim() || saysUnknown(slash[3]!.trim())))
  ) {
    return { livingMarker: false };
  }
  return {
    asWritten: full,
    given: given && !saysUnknown(given) ? given : undefined,
    surname: surname && !saysUnknown(surname) ? surname : undefined,
    livingMarker: false,
  };
}

const firstChild = (node: GedNode, ...tags: string[]) =>
  node.children.find((c) => tags.includes(c.tag));

const isRestricted = (node: GedNode) =>
  node.children.some(
    (c) =>
      c.tag === "RESN" && /\b(?:confidential|privacy|locked)\b/i.test(c.value),
  );

function parseEvent(node: GedNode): GedEvent {
  const dateNode = firstChild(node, "DATE");
  const placeNode = firstChild(node, "PLAC");
  const sources = node.children
    .filter((c) => c.tag === "SOUR" && c.value.trim())
    .map((c) => c.value.trim());
  return {
    date: dateNode?.value ? parseGedcomDate(dateNode.value) : undefined,
    place: placeNode?.value.trim() || undefined,
    sources,
  };
}

export function parseGedcom(raw: string): ParsedGedcom {
  const normalized = raw
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  const warnings: string[] = [];
  const roots: GedNode[] = [];
  const stack: GedNode[] = [];

  for (const line of lines) {
    if (!line.trim()) continue;
    const match = LINE_RE.exec(line);
    if (!match) continue;
    const level = Number(match[1]);
    const xref = match[2]?.trim();
    const tag = match[3]!.toUpperCase();
    const value = (match[4] ?? "").trim();

    if (tag === "CONT" && stack.length > 0) {
      const parent = stack[stack.length - 1]!;
      parent.value = parent.value ? `${parent.value}\n${value}` : value;
      continue;
    }
    if (tag === "CONC" && stack.length > 0) {
      const parent = stack[stack.length - 1]!;
      parent.value += value;
      continue;
    }
    // Skip private/identity tags completely so notes/SSNs/addresses never enter memory structs.
    if (PRIVATE_TAGS.has(tag)) {
      while (stack.length > level) stack.pop();
      // Push placeholder so nested children of a private tag are also dropped below.
      stack.push({ level, tag: "__SKIP__", value: "", children: [] });
      continue;
    }
    while (stack.length > level) stack.pop();
    if (stack.some((n) => n.tag === "__SKIP__")) continue;

    const node: GedNode = { level, xref, tag, value, children: [] };
    if (level === 0) roots.push(node);
    else if (stack.length > 0) stack[stack.length - 1]!.children.push(node);
    stack.push(node);
  }

  let version: string | undefined;
  let charset: string | undefined;
  let generator: string | undefined;
  const individuals = new Map<string, GedPerson>();
  const families = new Map<string, GedFamily>();
  const sources = new Map<string, GedSource>();

  for (const node of roots) {
    if (node.tag === "HEAD") {
      const gedc = firstChild(node, "GEDC");
      version = gedc ? firstChild(gedc, "VERS")?.value.trim() : undefined;
      charset = firstChild(node, "CHAR")?.value.trim();
      generator = firstChild(node, "SOUR")?.value.trim();
    } else if (node.tag === "INDI" && node.xref) {
      const nameNode = firstChild(node, "NAME");
      const parsedName = nameNode?.value
        ? parseName(nameNode.value)
        : { livingMarker: false };
      let given = parsedName.given;
      let surname = parsedName.surname;
      if (nameNode) {
        const givn = firstChild(nameNode, "GIVN")?.value.trim();
        const surn = firstChild(nameNode, "SURN")?.value.trim();
        if (givn && !saysLiving(givn) && !saysUnknown(givn)) given = givn;
        if (surn && !saysLiving(surn) && !saysUnknown(surn)) surname = surn;
      }
      const sexRaw = firstChild(node, "SEX")?.value.trim().toUpperCase();
      const sex =
        sexRaw === "M" || sexRaw === "F" || sexRaw === "U"
          ? (sexRaw.toLowerCase() as "m" | "f" | "u")
          : undefined;
      const birtNode =
        firstChild(node, "BIRT") ?? firstChild(node, "CHR", "BAPM");
      const deatNode = firstChild(node, "DEAT");
      const buriNode = firstChild(node, "BURI");
      const deatEvent = deatNode ? parseEvent(deatNode) : undefined;
      const buriEvent = buriNode ? parseEvent(buriNode) : undefined;
      const death = deatEvent
        ? {
            date: deatEvent.date ?? buriEvent?.date,
            place: deatEvent.place ?? buriEvent?.place,
            sources: deatEvent.sources.length
              ? deatEvent.sources
              : (buriEvent?.sources ?? []),
          }
        : buriEvent;
      const occu = firstChild(node, "OCCU")?.value.trim() || undefined;
      const famc = node.children
        .filter((c) => c.tag === "FAMC" && c.value)
        .map((c) => c.value.replace(/^@|@$/g, ""));
      const fams = node.children
        .filter((c) => c.tag === "FAMS" && c.value)
        .map((c) => c.value.replace(/^@|@$/g, ""));
      const srcs = node.children
        .filter((c) => c.tag === "SOUR" && c.value)
        .map((c) => c.value.trim());
      individuals.set(node.xref, {
        xref: node.xref,
        rawName: parsedName.asWritten,
        given,
        surname,
        sex,
        birth: birtNode ? parseEvent(birtNode) : undefined,
        death,
        diedFlag: !!deatNode,
        buriedFlag: !!buriNode,
        occupation: occu,
        famc,
        fams,
        sources: srcs,
        livingMarker: parsedName.livingMarker || isRestricted(node),
      });
    } else if (node.tag === "FAM" && node.xref) {
      const marrNode = firstChild(node, "MARR");
      families.set(node.xref, {
        xref: node.xref,
        husb: node.children
          .filter((c) => c.tag === "HUSB" && c.value)
          .map((c) => c.value.replace(/^@|@$/g, "")),
        wife: node.children
          .filter((c) => c.tag === "WIFE" && c.value)
          .map((c) => c.value.replace(/^@|@$/g, "")),
        chil: node.children
          .filter((c) => c.tag === "CHIL" && c.value)
          .map((c) => c.value.replace(/^@|@$/g, "")),
        marr: marrNode ? parseEvent(marrNode) : undefined,
        sources: node.children
          .filter((c) => c.tag === "SOUR" && c.value)
          .map((c) => c.value.trim()),
        restricted: isRestricted(node),
      });
    } else if (node.tag === "SOUR" && node.xref) {
      const titl = firstChild(node, "TITL")?.value.trim();
      const www = firstChild(node, "WWW", "_URL")?.value.trim();
      sources.set(node.xref, { xref: node.xref, title: titl, url: www });
    }
  }

  if (charset && !/^UTF-?8$/i.test(charset) && !/^ASCII$/i.test(charset)) {
    warnings.push(
      `This file declares character set "${charset}". If accented or non-Latin names look garbled, re-export it as UTF-8.`,
    );
  }
  const badChars = (normalized.match(/\uFFFD/g) ?? []).length;
  if (badChars > 0) {
    warnings.push(
      `Found ${badChars} replacement character(s) while reading UTF-8. Re-export the GEDCOM as UTF-8 for accurate names.`,
    );
  }
  if (!individuals.size && !families.size) {
    warnings.push(
      "No INDI (person) or FAM (family) records were found. Make sure this is a valid GEDCOM (.ged) file.",
    );
  }

  return {
    version,
    charset,
    generator,
    individuals,
    families,
    sources,
    warnings,
    lineCount: lines.length,
  };
}

// ---- Conversion to OpenAncestry records ----

export type ConvertOptions = {
  title: string;
  archive: string;
  reference: string;
  sourceUrl?: string;
  sourceWhere?: string;
  session: string;
  today?: string;
};

export type PreviewRow = {
  entryId: string;
  kind: string;
  date?: string;
  place?: string;
  people: {
    role: string;
    name?: string;
    withheld?: boolean;
    born?: string;
    died?: string;
  }[];
};

export type PublishBatch = {
  records: (DocumentRecord | ReadingRecord | LinkRecord)[];
  bytes: number;
  queries: number;
};

export type GedcomConversion = {
  docId: string;
  document: DocumentRecord;
  readings: ReadingRecord[];
  links: LinkRecord[];
  batches: PublishBatch[];
  preview: PreviewRow[];
  warnings: string[];
  stats: {
    totalIndividuals: number;
    totalFamilies: number;
    totalSources: number;
    exportedEntries: number;
    exportedPeople: number;
    withheldPeople: number;
    skippedFamilies: number;
    skippedIndividuals: number;
    linksCount: number;
    redactedSsns: number;
    readingCount: number;
    batchCount: number;
  };
};

type Entry = ReadingRecord["entries"][number];

function personIsPossiblyAlive(
  person: GedPerson,
  built: Person,
  entryDate: string | undefined,
  today: string,
): boolean {
  if (person.livingMarker) return true;
  if (built.deathDate?.iso || built.deathDate?.asWritten) return false;
  if (isIsoDate(built.birthDate?.iso))
    return !longAgo(built.birthDate!.iso, BORN_YEARS, today);
  if (isIsoDate(entryDate)) return !longAgo(entryDate, OTHER_YEARS, today);
  // No death date, no usable birth date, and no usable entry date -> withhold (matches docs/records.md rule 5).
  return true;
}

function sanitizeDate(
  gedDate: GedDate | undefined,
  stats: { redactedSsns: number },
) {
  if (!gedDate) return undefined;
  const asWritten = oneLine(gedDate.asWritten, 100, stats);
  if (!asWritten && !gedDate.iso) return undefined;
  return {
    ...(asWritten && { asWritten }),
    ...(gedDate.iso && { iso: gedDate.iso }),
    ...(gedDate.calendar && { calendar: gedDate.calendar }),
    ...(gedDate.approx && { approx: true }),
  };
}

function buildPerson(
  ind: GedPerson,
  role: string,
  entryDate: string | undefined,
  today: string,
  stats: { redactedSsns: number },
  warnings: string[],
  dateWarned: Set<string>,
): { person: Person; withheld: boolean; hasName: boolean } {
  const birthDate = sanitizeDate(ind.birth?.date, stats);
  let deathDate = sanitizeDate(ind.death?.date, stats);
  if (!deathDate && ind.diedFlag)
    deathDate = { asWritten: "deceased (date unknown)" };
  else if (!deathDate && ind.buriedFlag)
    deathDate = { asWritten: "buried (date unknown)" };

  // Check impossible dates before exporting (mirrors checkTimes in src/lib/records.ts).
  const bornY = isoYear(birthDate?.iso);
  const diedY = isoYear(deathDate?.iso);
  if (bornY !== undefined && diedY !== undefined) {
    if (bornY > diedY || diedY - bornY > 115) {
      if (!dateWarned.has(ind.xref)) {
        dateWarned.add(ind.xref);
        warnings.push(
          `Ignored conflicting dates for @${ind.xref}@ (${birthDate?.asWritten ?? bornY} – ${deathDate?.asWritten ?? diedY}). Check the original record.`,
        );
      }
      if (birthDate) delete birthDate.iso;
      if (deathDate) delete deathDate.iso;
    }
  }

  const draft: Person = {
    role,
    ...(birthDate && { birthDate }),
    ...(deathDate && { deathDate }),
  };
  if (personIsPossiblyAlive(ind, draft, entryDate, today)) {
    return {
      person: { role, withheld: true },
      withheld: true,
      hasName: false,
    };
  }

  const asWritten = ind.rawName ? oneLine(ind.rawName, 200, stats) : undefined;
  const given = ind.given ? oneLine(ind.given, 100, stats) : undefined;
  const surname = ind.surname ? oneLine(ind.surname, 100, stats) : undefined;
  const hasName = !!asWritten && !saysUnknown(asWritten);
  const birthPlace = ind.birth?.place
    ? oneLine(ind.birth.place, 200, stats)
    : undefined;
  const status = ind.occupation
    ? oneLine(ind.occupation, 200, stats)
    : undefined;

  const built: Person = {
    role,
    ...(hasName && {
      name: {
        asWritten: asWritten!,
        ...(given && !saysUnknown(given) && { given }),
        ...(surname && !saysUnknown(surname) && { surname }),
      },
    }),
    ...(ind.sex && { sex: ind.sex }),
    ...(birthDate && { birthDate }),
    ...(birthPlace && { birthPlace: { name: birthPlace } }),
    ...(deathDate && { deathDate }),
    ...(status && { status }),
  };
  return { person: built, withheld: false, hasName };
}

function assignRepeatNumbers(people: Person[]): void {
  const counts = new Map<string, number>();
  for (const p of people) counts.set(p.role, (counts.get(p.role) ?? 0) + 1);
  const seen = new Map<string, number>();
  for (const p of people) {
    if ((counts.get(p.role) ?? 0) >= 2) {
      const n = (seen.get(p.role) ?? 0) + 1;
      seen.set(p.role, n);
      p.n = n;
    }
  }
}

function uniqueEntryId(raw: string, used: Set<string>): string {
  const base =
    (entryKey(raw) || "entry").slice(0, 80).replace(/-+$/g, "") || "entry";
  let candidate = base;
  let i = 2;
  while (used.has(candidate)) {
    candidate = `${base}-${i}`;
    i++;
  }
  used.add(candidate);
  return candidate;
}

const QUERIES: Record<string, number> = {
  document: 9,
  reading: 14,
  link: 6,
};

function estimateQueries(rec: DocumentRecord | ReadingRecord | LinkRecord) {
  const type = rec.$type.split(".").at(-1)!;
  return (
    (QUERIES[type] ?? 6) + 3 * Math.floor(JSON.stringify(rec).length / 20_000)
  );
}

function chunkBatches(
  records: (DocumentRecord | ReadingRecord | LinkRecord)[],
): PublishBatch[] {
  const encoder = new TextEncoder();
  const batches: PublishBatch[] = [];
  let current: (DocumentRecord | ReadingRecord | LinkRecord)[] = [];
  let bytes = 2;
  let queries = 0;

  for (const rec of records) {
    const recBytes = encoder.encode(JSON.stringify(rec)).length + 2;
    const recQueries = estimateQueries(rec);
    if (
      current.length > 0 &&
      (current.length >= MAX_BATCH_RECORDS ||
        bytes + recBytes > MAX_BATCH_BYTES ||
        queries + recQueries > MAX_BATCH_QUERIES)
    ) {
      batches.push({ records: current, bytes, queries });
      current = [];
      bytes = 2;
      queries = 0;
    }
    current.push(rec);
    bytes += recBytes;
    queries += recQueries;
  }
  if (current.length > 0) batches.push({ records: current, bytes, queries });
  return batches;
}

export async function gedcomToRecords(
  parsed: ParsedGedcom,
  opts: ConvertOptions,
): Promise<GedcomConversion> {
  const today = opts.today ?? new Date().toISOString().slice(0, 10);
  const createdAt = new Date().toISOString();
  const warnings = [...parsed.warnings];
  const dateWarned = new Set<string>();
  const stats = {
    totalIndividuals: parsed.individuals.size,
    totalFamilies: parsed.families.size,
    totalSources: parsed.sources.size,
    exportedEntries: 0,
    exportedPeople: 0,
    withheldPeople: 0,
    skippedFamilies: 0,
    skippedIndividuals: 0,
    linksCount: 0,
    redactedSsns: 0,
    readingCount: 0,
    batchCount: 0,
  };

  const title = oneLine(opts.title, 300, stats) || "Imported GEDCOM tree";
  const archive = oneLine(opts.archive, 100, stats) || "GEDCOM";
  const reference = oneLine(opts.reference, 200, stats) || "tree";
  const session = oneLine(opts.session, 64, stats) || `gedcom-${Date.now()}`;
  const docId = await documentIdAsync(archive, reference);

  const urlErr = opts.sourceUrl ? isValidSourceUrl(opts.sourceUrl) : null;
  const sourceUrl =
    opts.sourceUrl?.trim() && !urlErr ? opts.sourceUrl.trim() : undefined;
  const sourceWhere =
    oneLine(opts.sourceWhere ?? "", 300, stats) ||
    "Contributor GEDCOM export (verify every claim against original records)";

  // Deliberately omit yearTo so the server checks every entry's own date and never exposes undated living people.
  const document: DocumentRecord = {
    $type: "org.openancestry.document",
    title,
    archive,
    reference,
    kind: "file",
    sources: [
      sourceUrl
        ? { url: sourceUrl, kind: "copy", access: "open" }
        : { where: sourceWhere, kind: "copy", access: "open" },
    ],
    session,
    createdAt,
  };

  const usedIds = new Set<string>();
  const entries: Entry[] = [];
  const preview: PreviewRow[] = [];
  const placed = new Set<string>();
  const keptIndividuals = new Set<string>();
  const withheldIndividuals = new Set<string>();
  const mentionsByIndi = new Map<string, string[]>();

  const recordMention = (xref: string, addr: string) => {
    const list = mentionsByIndi.get(xref);
    if (list) list.push(addr);
    else mentionsByIndi.set(xref, [addr]);
  };

  // 1. Families -> household entries (head + wife + son/daughter/child so OpenAncestry's kin() connects them).
  for (const fam of parsed.families.values()) {
    const members: { ind: GedPerson; role: string }[] = [];
    const seenInFam = new Set<string>();
    const addMember = (id: string, role: string) => {
      if (seenInFam.has(id)) return;
      const ind = parsed.individuals.get(id);
      if (!ind) return;
      seenInFam.add(id);
      members.push({ ind, role });
    };
    const hasHusb = fam.husb.length > 0;
    for (const id of fam.husb) addMember(id, "head");
    for (const id of fam.wife) addMember(id, hasHusb ? "wife" : "head");
    for (const id of fam.chil) {
      const ind = parsed.individuals.get(id);
      if (!ind) continue;
      const role =
        ind.sex === "m" ? "son" : ind.sex === "f" ? "daughter" : "child";
      addMember(id, role);
    }
    if (fam.restricted) {
      for (const m of members) {
        placed.add(m.ind.xref);
        withheldIndividuals.add(m.ind.xref);
      }
      stats.skippedFamilies++;
      continue;
    }
    if (!members.length) {
      stats.skippedFamilies++;
      continue;
    }

    const marrDate = sanitizeDate(fam.marr?.date, stats);
    const marrPlace = fam.marr?.place
      ? oneLine(fam.marr.place, 200, stats)
      : undefined;
    const entryDateIso = marrDate?.iso;

    const built = members.map((m) => ({
      xref: m.ind.xref,
      ...buildPerson(
        m.ind,
        m.role,
        entryDateIso,
        today,
        stats,
        warnings,
        dateWarned,
      ),
    }));

    const keptNamed = built.filter((b) => !b.withheld && b.hasName);
    if (!keptNamed.length) {
      for (const b of built) {
        placed.add(b.xref);
        if (b.withheld) withheldIndividuals.add(b.xref);
      }
      stats.skippedFamilies++;
      continue;
    }

    const people = built.map((b) => b.person);
    assignRepeatNumbers(people);
    const entryId = uniqueEntryId(`fam-${fam.xref}`, usedIds);

    built.forEach((b, i) => {
      const p = people[i]!;
      placed.add(b.xref);
      if (b.withheld) {
        withheldIndividuals.add(b.xref);
      } else if (b.hasName) {
        keptIndividuals.add(b.xref);
        recordMention(b.xref, mentionAddress(docId, 0, entryId, p.role, p.n));
      }
    });

    const entry: Entry = {
      id: entryId,
      kind: "household",
      ...(marrDate && { date: marrDate }),
      ...(marrPlace && { place: { name: marrPlace } }),
      people,
    };
    entries.push(entry);
    stats.exportedEntries++;
    if (preview.length < 25) {
      preview.push({
        entryId,
        kind: "household",
        date: marrDate?.asWritten,
        place: marrPlace,
        people: people.map((p) => ({
          role: p.n ? `${p.role}.${p.n}` : p.role,
          name: p.name?.asWritten,
          withheld: p.withheld,
          born: p.birthDate?.asWritten,
          died: p.deathDate?.asWritten,
        })),
      });
    }
  }

  // 2. Standalone individuals (not in any exported family entry).
  for (const ind of parsed.individuals.values()) {
    if (placed.has(ind.xref)) continue;
    const birthDate = sanitizeDate(ind.birth?.date, stats);
    const deathDate = sanitizeDate(ind.death?.date, stats);
    const kind = birthDate ? "birth" : deathDate ? "death" : "other";
    const role = kind === "death" ? "deceased" : "child";
    const eventDate = kind === "birth" ? birthDate : deathDate;
    const eventPlace =
      kind === "birth"
        ? ind.birth?.place
          ? oneLine(ind.birth.place, 200, stats)
          : undefined
        : ind.death?.place
          ? oneLine(ind.death.place, 200, stats)
          : undefined;

    const built = buildPerson(
      ind,
      role,
      eventDate?.iso,
      today,
      stats,
      warnings,
      dateWarned,
    );
    if (built.withheld || !built.hasName) {
      if (built.withheld) withheldIndividuals.add(ind.xref);
      stats.skippedIndividuals++;
      continue;
    }

    // Ensure non-household entries never violate born > entry.date.
    const bornY = isoYear(built.person.birthDate?.iso);
    const atY = isoYear(eventDate?.iso);
    const safeEventDate =
      bornY !== undefined && atY !== undefined && bornY > atY
        ? undefined
        : eventDate;

    const entryId = uniqueEntryId(`indi-${ind.xref}`, usedIds);
    const entry: Entry = {
      id: entryId,
      kind,
      ...(safeEventDate && { date: safeEventDate }),
      ...(eventPlace && { place: { name: eventPlace } }),
      people: [built.person],
    };
    entries.push(entry);
    stats.exportedEntries++;
    keptIndividuals.add(ind.xref);
    if (preview.length < 25) {
      preview.push({
        entryId,
        kind,
        date: safeEventDate?.asWritten,
        place: eventPlace,
        people: [
          {
            role,
            name: built.person.name?.asWritten,
            born: built.person.birthDate?.asWritten,
            died: built.person.deathDate?.asWritten,
          },
        ],
      });
    }
  }

  // 3. Chunk entries into readings (page 0, no images).
  const readings: ReadingRecord[] = [];
  for (let i = 0; i < entries.length; i += ENTRIES_PER_READING) {
    readings.push({
      $type: "org.openancestry.reading",
      document: docId,
      page: 0,
      entries: entries.slice(i, i + ENTRIES_PER_READING),
      reader: { kind: "index", name: "GEDCOM import" },
      session,
      createdAt,
    });
  }

  // 4. Cross-family identity links for non-withheld individuals appearing in multiple families.
  const links: LinkRecord[] = [];
  for (const [xref, addrs] of mentionsByIndi) {
    if (addrs.length < 2) continue;
    const first = addrs[0]!;
    const safeXref = oneLine(xref, 40, stats);
    for (let i = 1; i < addrs.length; i++) {
      const other = addrs[i]!;
      if (other === first) continue;
      links.push({
        $type: "org.openancestry.link",
        a: first,
        b: other,
        relation: "same",
        certainty: "likely",
        because: `Same individual record (@${safeXref}@) in imported GEDCOM file. Verify against original sources.`,
        by: { kind: "index", name: "GEDCOM import" },
        session,
        createdAt,
      });
    }
  }

  stats.exportedPeople = keptIndividuals.size;
  stats.withheldPeople = withheldIndividuals.size;
  stats.linksCount = links.length;
  stats.readingCount = readings.length;

  const allRecords: (DocumentRecord | ReadingRecord | LinkRecord)[] =
    readings.length ? [document, ...readings, ...links] : [];
  const batches = chunkBatches(allRecords);
  stats.batchCount = batches.length;

  if (stats.withheldPeople > 0) {
    warnings.push(
      `Withheld ${stats.withheldPeople} person(s) who may be alive, have a living/private label, or lack a confirmed date at least ${BORN_YEARS} years ago.`,
    );
  }
  if (stats.redactedSsns > 0) {
    warnings.push(
      `Redacted ${stats.redactedSsns} value(s) matching a US Social Security number pattern.`,
    );
  }
  if (!readings.length) {
    warnings.push(
      "No historical entries remained after privacy filtering. Only deceased people or people dated 60+ years ago can be exported.",
    );
  }

  return {
    docId,
    document,
    readings,
    links,
    batches,
    preview,
    warnings,
    stats,
  };
}

export function recordsToJsonl(
  document: DocumentRecord,
  readings: ReadingRecord[],
  links: LinkRecord[],
): string {
  return [document, ...readings, ...links]
    .map((r) => JSON.stringify(r))
    .join("\n");
}

/** Tiny invented example family (no real people) to let visitors try /import immediately. */
export const EXAMPLE_GEDCOM = `0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
1 SOUR ExampleTree
0 @I1@ INDI
1 NAME Per /Testsson/
1 SEX M
1 BIRT
2 DATE 14 MAY 1852
2 PLAC Exempelby, Sweden
1 DEAT
2 DATE 3 NOV 1924
2 PLAC Exempelby, Sweden
1 OCCU Blacksmith
1 FAMS @F1@
0 @I2@ INDI
1 NAME Anna /Persdotter/
1 SEX F
1 BIRT
2 DATE ABT 1856
2 PLAC Exempelby, Sweden
1 DEAT
2 DATE 1931
2 PLAC Exempelby, Sweden
1 FAMS @F1@
0 @I3@ INDI
1 NAME Johan August /Testsson/
1 SEX M
1 BIRT
2 DATE 12 APR 1882
2 PLAC Exempelby, Sweden
1 FAMC @F1@
1 FAMS @F2@
0 @I4@ INDI
1 NAME Maria /Lindholm/
1 SEX F
1 BIRT
2 DATE 1886
2 PLAC Norrby, Sweden
1 DEAT
2 DATE 1954
1 FAMS @F2@
0 @I5@ INDI
1 NAME Maja /Testsson/
1 SEX F
1 BIRT
2 DATE 1998
2 PLAC Stockholm, Sweden
1 FAMC @F2@
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 CHIL @I3@
1 MARR
2 DATE 1879
2 PLAC Exempelby, Sweden
0 @F2@ FAM
1 HUSB @I3@
1 WIFE @I4@
1 CHIL @I5@
1 MARR
2 DATE 1912
2 PLAC Exempelby, Sweden
0 TRLR
`;
