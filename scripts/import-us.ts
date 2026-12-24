// Samples from NARA's Access to Archival Databases (AAD).
//   bun scripts/import-us.ts [passengers|social-security]
// Social Security pages are never written to disk: they hold numbers and parents' names.
// Social Security numbers are used in memory only, to match application and death records.
import {
  documentId,
  hideLiving,
  mentionAddress,
  validateRecord,
  type DocumentRecord,
  type ReadingRecord,
} from "../src/lib/records";

const AAD = "https://aad.archives.gov/aad/";
const UA = "Mozilla/5.0 (compatible; research-script)";
const NOW = new Date().toISOString();
const reader = { kind: "index", name: "NARA AAD" };
const ROOT = new URL("..", import.meta.url).pathname;

// AAD answers 403 when asked too fast (seen at one request per 0.6 s and 1.5 s): 10 a minute, and stop on any refusal.
// Passenger pages are kept in raw/ so that a second run asks for nothing twice.
let RAW = `${ROOT}samples/us-passengers/raw/`;
/** For long runs that keep no pages. */
export const keepNoPages = () => void (RAW = "");
const jar = new Map<string, string>();
let last = 0;
async function get(path: string): Promise<string> {
  const cache =
    RAW && path.includes("cat=GP44")
      ? `${RAW}${Bun.hash(path).toString(36)}.html`
      : "";
  if (cache && (await Bun.file(cache).exists())) return Bun.file(cache).text();
  for (let i = 0; i < 8; i++) {
    await Bun.sleep(Math.max(0, last + 6000 - Date.now()));
    last = Date.now();
    const res = await fetch(AAD + path, {
      headers: {
        "User-Agent": UA,
        Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "),
      },
      signal: AbortSignal.timeout(90_000),
    });
    for (const c of res.headers.getSetCookie()) {
      const [k = "", ...v] = c.split(";")[0]!.split("=");
      jar.set(k, v.join("="));
    }
    if (!res.ok)
      throw new Error(
        `AAD: HTTP ${res.status} for a ${path.split("?")[0]} request`,
      );
    const text = new TextDecoder("latin1").decode(await res.arrayBuffer());
    if (text.includes("<title>Please Wait")) continue; // AAD's ordinary loading page
    if (cache) await Bun.write(cache, text);
    return text;
  }
  throw new Error("AAD kept answering with its loading page");
}

const unescape = (s: string) =>
  s
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

export type Row = Record<string, string>;
type Filter = {
  col: number;
  width: number;
  value: string;
  any?: boolean;
  code?: boolean;
};

export function query(
  dt: number,
  cat: string,
  columns: number[],
  filters: Filter[],
): string {
  const p = [
    `dt=${dt}`,
    `sc=${columns.join(",")}`,
    `cat=${cat}`,
    "tf=F",
    "bc=,sl,fd",
    "q=",
    "rpp=50",
  ];
  for (const f of filters) {
    p.push(`nfo_${f.col}=V,${f.width},1900`);
    if (f.code) p.push(`cl_${f.col}=${f.value}`);
    else
      p.push(
        `op_${f.col}=${f.any ? 1 : 0}`,
        `txt_${f.col}=${encodeURIComponent(f.value).replace(/%20/g, "+").replace(/%2A/g, "*")}`,
      );
  }
  return p.join("&");
}

/** Result pages of one search, up to `max` rows. `rid` is AAD's number for the record. */
export async function search(
  q: string,
  max = 1000,
): Promise<{ rows: (Row & { rid: string })[]; total: number; first: string }> {
  const rows: (Row & { rid: string })[] = [];
  let total = 0;
  let first = "";
  for (let pg = 1; rows.length < max; pg++) {
    const html = (
      await get(`display-partial-records.jsp?${q}&pg=${pg}`)
    ).replace(/<script[\s\S]*?<\/script>/g, "");
    if (pg === 1) first = html;
    total = Number(
      (/found\s+([\d,]+)\s+partial/.exec(unescape(html))?.[1] ?? "0").replace(
        /,/g,
        "",
      ),
    );
    const head: string[] = [];
    let found = 0;
    for (const tr of html.match(/<tr[\s\S]*?<\/tr>/g) ?? []) {
      const cells = (tr.match(/<t[hd][\s\S]*?<\/t[hd]>/g) ?? []).map(unescape);
      const rid = /record-detail\.jsp\?[^"]*?rid=(\d+)/.exec(tr)?.[1];
      if (!rid && cells.includes("View Record")) head.push(...cells);
      if (!rid || !head.length) continue;
      rows.push({
        ...Object.fromEntries(head.map((h, i) => [h, cells[i] ?? ""])),
        rid,
      });
      found++;
    }
    if (total && !found && pg === 1)
      throw new Error(
        "Could not read the result table; the page layout changed",
      );
    if (!found || rows.length >= total) break;
  }
  return { rows: rows.slice(0, max), total, first };
}

function parseCsv(text: string): Row[] {
  const all: string[][] = [[]];
  for (const m of text.matchAll(/("(?:[^"]|"")*"|[^,\r\n]*)(,|\r?\n|$)/g)) {
    all.at(-1)!.push(m[1]!.replace(/^"|"$/g, "").replace(/""/g, '"').trim());
    if (m[2] !== ",") all.push([]);
  }
  const [head = [], ...rest] = all;
  return rest
    .filter((r) => r.length === head.length)
    .map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]!])));
}

/** AAD's own "Download Results" CSV: every column, for searches of up to 1,000 rows. */
async function download(firstPage: string): Promise<Row[]> {
  const popup = /popup\('(popup-download[^']*)'/.exec(firstPage)?.[1];
  if (!popup) throw new Error("No download link on the result page");
  const page = await get(decodeURIComponent(popup).replace(/ /g, "+"));
  const link = /href="(download-results\?ft=T[^"]*)"/.exec(page)?.[1];
  if (!link) throw new Error("No CSV link in the download window");
  return parseCsv(await get(link.replace(/&amp;/g, "&").replace(/ /g, "+")));
}

const words = (s = "") => s.replace(/\s+/g, " ").trim();
export const known = (s = "") =>
  /^(u|unk|unkn|unknown|z+|x+|\?+|\.+|-+)?$/i.test(words(s)) ? "" : words(s);
const sexOf = (s = "") =>
  /^(1|m|male)$/i.test(s) ? "m" : /^(2|f|female)$/i.test(s) ? "f" : undefined;
const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

function dateOf(y = "", m = "", d = "") {
  if (!/^(1[6-9]|20)\d\d$/.test(y)) return undefined;
  const month = /^\d+$/.test(m)
    ? Number(m)
    : MONTHS.indexOf(m.toLowerCase()) + 1;
  let iso = y;
  if (month >= 1 && month <= 12) {
    iso += `-${String(month).padStart(2, "0")}`;
    if (/^\d+$/.test(d) && +d >= 1 && +d <= 31)
      iso += `-${String(+d).padStart(2, "0")}`;
  }
  return { iso };
}

function nameOf(given: string, middle: string, surname: string, suffix = "") {
  const asWritten = words([given, middle, surname, suffix].join(" "));
  return {
    asWritten: asWritten || "?",
    ...(given && { given: words(`${given} ${middle}`) }),
    ...(surname && { surname }),
  };
}

export function doc(
  title: string,
  reference: string,
  url: string,
  kind: string,
  yearFrom: number,
  yearTo: number,
): DocumentRecord {
  return {
    $type: "org.openancestry.document",
    title,
    archive: "NARA",
    reference,
    kind: "dataset",
    recordKinds: [kind],
    yearFrom,
    yearTo,
    languages: ["en"],
    sources: [
      {
        url,
        kind: "index",
        rights: "NARA use restriction: Unrestricted",
        access: "open",
      },
    ],
    createdAt: NOW,
  };
}

const idOf = (d: DocumentRecord) => documentId(d.archive, d.reference);

function readings(
  d: DocumentRecord,
  entries: ReadingRecord["entries"],
): ReadingRecord[] {
  const out: ReadingRecord[] = [];
  for (let i = 0; i < entries.length; i += 500) {
    const r: ReadingRecord = {
      $type: "org.openancestry.reading",
      document: idOf(d),
      page: 0,
      complete: false,
      entries: entries.slice(i, i + 500),
      reader,
      createdAt: NOW,
    };
    out.push(hideLiving(r, d.yearTo));
  }
  return out;
}

async function save(source: string, records: any[], docs: DocumentRecord[]) {
  const bad = records.flatMap((r) => {
    const v = validateRecord(r, {
      document: docs.find((d) => idOf(d) === r.document),
    });
    return v.ok ? [] : v.errors;
  });
  if (bad.length)
    throw new Error(`Invalid records:\n${bad.slice(0, 10).join("\n")}`);
  await Bun.write(
    `${ROOT}samples/${source}/records.jsonl`,
    records.map((r) => JSON.stringify(r)).join("\n") + "\n",
  );
  console.log(`${source}: ${records.length} records, valid`);
}

// ---- Social Security (NUMIDENT) ----

const APP_FILES = [3446, 3447, 3428, 3429, 3430, 3432, 3433, 3434, 3435];
const DEATH_FILES = [3400, 3401, 3402, 3403, 3404, 3405, 3406, 3407, 3408];
const APP = {
  columns: [31504, 31432, 31460, 31508, 31447, 31491, 31466],
  city: 31491,
  country: 31466,
};
const DEATH = { columns: [31405, 31421, 31423, 31394, 31414], ssn: 31405 };
const SSN = "SOCIAL SECURITY NUMBER";

// Points for the map, for the three sample towns only.
const POINTS = {
  SE: { lat: "56.5787", lon: "15.4477", wikidata: "Q2238302" },
  NL: { lat: "51.9667", lon: "6.7167", wikidata: "Q72974" },
  IE: { lat: "53.9589", lon: "-10.0389", wikidata: "Q631581" },
} as Record<string, { lat: string; lon: string; wikidata: string }>;

type Town = {
  name: string;
  country: string;
  cc: string;
  searches: { city: string; code?: string }[];
  match: (city: string, country: string) => boolean;
};
const US_STATE_OR_US = (c: string) =>
  !/ireland|hibernia|kingdom|britain|england|^$/i.test(c);
const TOWNS: Town[] = [
  {
    name: "Långasjö",
    country: "Sweden",
    cc: "SE",
    searches: [{ city: "LAN* LON*", code: "SWf" }],
    // LANGASJO, LANGSJO, LONGASJO, LANGASIO, LONGESGO... but not Långsele, Långaskruv or Långshyttan
    match: (c) => /^L[AO]NG?[AEO]? ?(SJ|SIO|SHO|SHU|SGO|SOE|SCHO|SO$)/.test(c),
  },
  {
    name: "Winterswijk",
    country: "Netherlands",
    cc: "NL",
    searches: [
      { city: "WIN* WEN*", code: "NLf" },
      { city: "WINTERSW* WINTERSV*" },
    ],
    match: (c) => /^W[IE]N[DT]ERS? ?[WV]/.test(c),
  },
  {
    name: "Achill",
    country: "Ireland",
    cc: "IE",
    searches: [
      { city: "ACH* ACC* DOO* DUG* BUN*", code: "EIf" },
      { city: "ACHIL*" },
    ],
    match: (c, country) =>
      !US_STATE_OR_US(country) &&
      /^(AC+H?IL|DOOAGH|DOOEGA|DUGORT|DOOGORT|DOONIVER|BUNACURR)/.test(c),
  },
];

async function socialSecurity() {
  const appDoc = doc(
    "NUMIDENT: Social Security application (SS-5) files",
    "NAID 12004494 Application (SS-5) Files",
    `${AAD}series-description.jsp?s=5057&cat=GP22&bc=,sl`,
    "social-security",
    1936,
    2007,
  );
  const deathDoc = doc(
    "NUMIDENT: Social Security death files",
    "NAID 12004494 Death Files",
    `${AAD}series-description.jsp?s=5057&cat=GP22&bc=,sl`,
    "death",
    1936,
    2007,
  );
  const link = (dt: number, rid: string) =>
    `${AAD}record-detail.jsp?dt=${dt}&rid=${rid}&tf=F`;

  type App = { town: Town; dt: number; rid: string; row: Row };
  const people = new Map<string, App[]>(); // by number, in memory only
  for (const town of TOWNS) {
    const dropped = new Map<string, number>();
    let count = 0;
    for (const dt of APP_FILES) {
      for (const s of town.searches) {
        const filters: Filter[] = [
          { col: APP.city, width: 12, value: s.city, any: true },
        ];
        if (s.code)
          filters.push({
            col: APP.country,
            width: 3,
            value: s.code,
            code: true,
          });
        const hits = await search(query(dt, "GP22", APP.columns, filters));
        if (hits.total > 1000)
          throw new Error(
            `${town.name}: more than 1,000 rows, narrow the search`,
          );
        const wanted = hits.rows.filter((r) => {
          const city = r["PLACE OF BIRTH CITY"] ?? "";
          const ok = town.match(
            city,
            r["STATE OR FOREIGN COUNTRY OF BIRTH"] ?? "",
          );
          if (!ok && s.code) dropped.set(city, (dropped.get(city) ?? 0) + 1);
          return ok;
        });
        if (!wanted.length) continue;
        const full = await download(hits.first);
        for (const w of wanted) {
          const number = w[SSN]!;
          const same = (people.get(number) ?? []).some(
            (a) => a.dt === dt && a.rid === w.rid,
          );
          if (same || (!people.has(number) && count >= 150)) continue;
          const i = full.findIndex(
            (f) =>
              f[SSN] === number &&
              f["LAST NAME"] === w["LAST NAME"] &&
              f["FIRST NAME"] === w["FIRST NAME"] &&
              f["PLACE OF BIRTH CITY"] === w["PLACE OF BIRTH CITY"],
          );
          if (i < 0)
            throw new Error("A result row is missing from the download");
          if (!people.has(number)) count++;
          people.set(number, [
            ...(people.get(number) ?? []),
            { town, dt, rid: w.rid, row: full.splice(i, 1)[0]! },
          ]);
        }
      }
    }
    console.log(
      `${town.name}: ${count} people. Not taken:`,
      [...dropped].map(([c, n]) => `${c} ${n}`).join(", "),
    );
  }

  // Death records for those numbers, fourteen to a search (the box holds 150 characters).
  // First the file for the applicant's surname; then every file for the rest (surnames change).
  const deaths = new Map<string, { dt: number; rid: string; row: Row }>();
  const numbers = [...people.keys()];
  const fileOf = (surname: string) =>
    "ACEHKMOSU".split("").findLastIndex((c) => surname >= c);
  async function lookUp(dt: number, wanted: string[]) {
    for (let i = 0; i < wanted.length; i += 14) {
      const hits = await search(
        query(dt, "GP22", DEATH.columns, [
          {
            col: DEATH.ssn,
            width: 9,
            value: wanted.slice(i, i + 14).join(" "),
            any: true,
          },
        ]),
      );
      if (!hits.rows.length) continue;
      const full = await download(hits.first);
      for (const h of hits.rows) {
        const row = full.find((f) => f[SSN] === h[SSN]);
        if (row) deaths.set(h[SSN]!, { dt, rid: h.rid, row });
      }
    }
  }
  for (const [i, dt] of DEATH_FILES.entries()) {
    await lookUp(
      dt,
      numbers.filter((n) =>
        people.get(n)!.some((a) => fileOf(a.row["LAST NAME"] ?? "") === i),
      ),
    );
  }
  for (const [i, dt] of DEATH_FILES.entries()) {
    await lookUp(
      dt,
      numbers.filter(
        (n) =>
          !deaths.has(n) &&
          !people.get(n)!.some((a) => fileOf(a.row["LAST NAME"] ?? "") === i),
      ),
    );
  }
  console.log(`death records: ${deaths.size} of ${numbers.length}`);

  const appEntries: ReadingRecord["entries"] = [];
  const deathEntries: ReadingRecord["entries"] = [];
  const links: any[] = [];
  const spellings: Record<string, Record<string, number>> = {};
  let noDeath = 0;
  for (const [number, apps] of people) {
    const death = deaths.get(number);
    const d = death?.row;
    const born = (r: Row) =>
      dateOf(
        r["DATE OF BIRTH (YEAR)"],
        r["DATE OF BIRTH (MONTH)"],
        r["DATE OF BIRTH (DAY)"],
      );
    const died =
      d &&
      dateOf(
        d["DATE OF DEATH (YEAR)"],
        d["DATE OF DEATH (MONTH)"],
        d["DATE OF DEATH (DAY)"],
      );
    if (
      !died &&
      !(
        Number(born(apps[0]!.row)?.iso.slice(0, 4)) <=
        new Date().getUTCFullYear() - 60
      )
    ) {
      noDeath++; // may be alive by the rules: left out altogether
      continue;
    }
    const { town } = apps[0]!;
    const city0 = apps[0]!.row["PLACE OF BIRTH CITY"]!;
    (spellings[town.name] ??= {})[city0] ??= 0;
    spellings[town.name]![city0]!++;

    if (death && d) {
      deathEntries.push({
        id: `${death.dt}-${death.rid}`,
        kind: "death",
        ...(died && { date: died }),
        url: link(death.dt, death.rid),
        people: [
          {
            role: "deceased",
            name: nameOf(
              known(d["FIRST NAME"]),
              known(d["MIDDLE NAME"]),
              known(d["LAST NAME"]),
              known(d["SUFFIX NAME"]),
            ),
            ...(sexOf(d["SEX"]) && { sex: sexOf(d["SEX"]) }),
            ...(born(d) && { birthDate: born(d) }),
            ...(died && { deathDate: died }),
          },
        ],
      });
    }
    for (const a of apps) {
      const r = a.row;
      const id = `${a.dt}-${a.rid}`;
      const city = words(r["PLACE OF BIRTH CITY"]);
      const made = dateOf(
        r["CYCLE DATE (YEAR)"],
        r["CYCLE DATE (MONTH)"],
        r["CYCLE DATE (DAY)"],
      );
      const given = known(r["FIRST NAME"]);
      const doubtful = town.cc === "SE" && /SGO|SO$/.test(city);
      const doubts = [
        ...(city.length >= 12
          ? [
              {
                field: "birthPlace",
                other: [town.name],
                note: "The city field holds 12 characters, so this may be cut off.",
              },
            ]
          : []),
        ...(doubtful
          ? [
              {
                field: "birthPlace",
                other: [],
                note: `May not be ${town.name}: the spelling is far from it.`,
              },
            ]
          : []),
      ];
      const parents = (["FATHER", "MOTHER"] as const).filter(
        (p) => known(r[`${p}'S FIRST NAME`]) || known(r[`${p}'S LAST NAME`]),
      );
      appEntries.push({
        id,
        kind: "social-security",
        ...(made && { date: made }),
        url: link(a.dt, a.rid),
        people: [
          {
            role: "applicant",
            name: nameOf(
              given,
              known(r["MIDDLE NAME"]),
              known(r["LAST NAME"]),
              known(r["SUFFIX NAME"]),
            ),
            ...(sexOf(r["SEX"]) && { sex: sexOf(r["SEX"]) }),
            ...(born(r) && { birthDate: born(r) }),
            birthPlace: {
              name: city,
              country: town.cc,
              ...(!doubtful && POINTS[town.cc]),
            },
            ...(died && { deathDate: died }),
            ...(doubts.length && { doubts }),
          },
          ...parents.map((p) => ({ role: p.toLowerCase(), withheld: true })),
        ],
      });
      if (death) {
        links.push({
          $type: "org.openancestry.link",
          a: mentionAddress(idOf(appDoc), 0, id, "applicant"),
          b: mentionAddress(
            idOf(deathDoc),
            0,
            `${death.dt}-${death.rid}`,
            "deceased",
          ),
          relation: "same",
          certainty: "likely",
          because:
            "NARA's NUMIDENT application and death records carry the same Social Security number (not stored here). The applicant's death date is taken from the death record.",
          by: reader,
          createdAt: NOW,
        });
      }
    }
  }
  console.log(
    "kept spellings:",
    JSON.stringify(spellings),
    "| left out for want of a death record:",
    noDeath,
  );
  await save(
    "us-social-security",
    [
      appDoc,
      deathDoc,
      ...readings(appDoc, appEntries),
      ...readings(deathDoc, deathEntries),
      ...links,
    ],
    [appDoc, deathDoc],
  );
}

// ---- Passenger lists (Castle Garden files in AAD) ----

// columns: manifest, last, first, age, sex, occupation, country of departure, province, town, destination, country of birth
export const LISTS = [
  {
    dt: 3259,
    title:
      "Passengers from the Russian Empire, Austria-Hungary, the Netherlands, Scandinavia and other European countries",
    from: 1820,
    to: 1902,
    columns: [
      30611, 30612, 30613, 30614, 30615, 30617, 30619, 30620, 30621, 30627,
      30645,
    ],
    towns: [
      ["SUWALKI", 40, "PL"],
      ["LOMZA", 35, "PL"],
      ["ODESSA", 40, "UA"],
      ["WINTERSWIJK", 10, "NL"],
      ["LANGASJO", 5, "SE"],
    ],
  },
  {
    dt: 3160,
    title: "German, French and Swiss passengers",
    from: 1820,
    to: 1907,
    columns: [
      31072, 31073, 31074, 31075, 31076, 31078, 31080, 31082, 31083, 31090,
      31109,
    ],
    towns: [
      ["DARMSTADT", 15, "DE"],
      ["OSNABRUCK", 15, "DE"],
      ["MAINZ", 15, "DE"],
      ["STUTTGART", 15, "DE"],
    ],
  },
  {
    dt: 3280,
    title: "Italian passengers",
    from: 1830,
    to: 1912,
    columns: [
      30812, 30813, 30814, 30815, 30816, 30818, 30820, 30822, 30823, 30830,
      30849,
    ],
    towns: [
      ["PALERMO", 15, "IT"],
      ["POTENZA", 15, "IT"],
      ["AVELLINO", 15, "IT"],
      ["LUCCA", 15, "IT"],
    ],
  },
  {
    dt: 3300,
    title: "Passengers from Ireland and the United Kingdom",
    from: 1832,
    to: 1902,
    columns: [
      30973, 30974, 30976, 30977, 30978, 30980, 30982, 30984, 30985, 30992,
      31011,
    ],
    towns: [
      ["ACHILL", 15, "IE"],
      ["SKIBBEREEN", 15, "IE"],
      ["TRALEE", 15, "IE"],
      ["CASTLEBAR", 15, "IE"],
      ["DINGLE", 15, "IE"],
    ],
  },
] as const;

// Most arrivals in each of the four samples were here (checked 23 December 2026).
export const NEW_YORK = {
  name: "New York",
  country: "US",
  lat: "40.7128",
  lon: "-74.0060",
  wikidata: "Q60",
};

/** Ship, port and arrival date from the manifest header file, twenty manifests to a search. */
export async function manifests(
  rows: Row[],
  have = new Map<string, Row>(),
): Promise<Map<string, Row>> {
  const ids = [
    ...new Set(
      rows
        .map((r) => r["MANIFEST IDENTIFICATION NUMBER"]!)
        .filter((id) => id && !have.has(id)),
    ),
  ];
  for (let i = 0; i < ids.length; i += 20) {
    const hits = await search(
      query(
        3279,
        "GP44",
        [30273, 30274, 30275, 30276, 30277],
        [
          {
            col: 30273,
            width: 30,
            value: ids.slice(i, i + 20).join(" "),
            any: true,
          },
        ],
      ),
    );
    for (const r of hits.rows)
      have.set(r["MANIFEST IDENTIFICATION NUMBER"]!, r);
  }
  return have;
}

/** One row of a passenger file as an entry. */
export function passenger(
  dt: number,
  rid: string,
  row: Row,
  ships: Map<string, Row>,
  cc: string,
): ReadingRecord["entries"][number] {
  const ship = ships.get(row["MANIFEST IDENTIFICATION NUMBER"]!);
  const [, m, d, y] =
    /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(ship?.["DATE OF ARRIVAL"] ?? "") ?? [];
  const arrived = dateOf(y, m, d);
  const age = known(row["AGE"]).replace(/^age /i, "");
  const birth = known(row["COUNTRY OF BIRTH"]);
  const port = known(ship?.["PORT OF ARRIVAL"]);
  const note = [
    ship &&
      known(ship["SHIP NAME"]) &&
      `Ship ${words(ship["SHIP NAME"])} from ${words(ship["PORT OF DEPARTURE (EMBARKATION)"])}.`,
    known(row["DESTINATION CITY/TOWN IN UNITED STATES"]) &&
      `Destination as indexed: ${words(row["DESTINATION CITY/TOWN IN UNITED STATES"])}.`,
    `Manifest ${row["MANIFEST IDENTIFICATION NUMBER"]}.`,
  ]
    .filter(Boolean)
    .join(" ");
  return {
    id: `${dt}-${rid}`,
    kind: "migration",
    ...(arrived && {
      date: { asWritten: ship!["DATE OF ARRIVAL"]!, ...arrived },
    }),
    ...(port && { place: { name: port, country: "US" } }),
    url: `${AAD}record-detail.jsp?dt=${dt}&rid=${rid}&tf=F`,
    note,
    people: [
      {
        role: "passenger",
        name: nameOf(known(row["FIRST NAME"]), "", known(row["LAST NAME"])),
        ...(sexOf(row["SEX"]) && { sex: sexOf(row["SEX"]) }),
        ...(age && { age }),
        ...(birth && { birthPlace: { name: birth } }),
        residence: {
          name: words(row["CITY/TOWN/VILLAGE OF DEPARTURE"]),
          country: cc,
          ...(/^(WINTERSWIJK|ACHILL)$/.test(
            words(row["CITY/TOWN/VILLAGE OF DEPARTURE"]),
          ) && POINTS[cc]),
        },
        ...(known(row["OCCUPATION"]) && { status: words(row["OCCUPATION"]) }),
      },
    ],
  };
}

async function passengers() {
  const docs: DocumentRecord[] = [];
  const picked: { list: number; rid: string; row: Row; cc: string }[] = [];
  for (const [n, list] of LISTS.entries()) {
    docs.push({
      ...doc(
        list.title,
        `NAID 229630476 ${list.title}`,
        `${AAD}fielded-search.jsp?dt=${list.dt}&cat=GP44&tf=F&bc=,sl`,
        "migration",
        list.from,
        list.to,
      ),
      places: [NEW_YORK],
    });
    for (const [town, want, cc] of list.towns) {
      const hits = await search(
        query(
          list.dt,
          "GP44",
          [...list.columns],
          [{ col: list.columns[8], width: 30, value: town }],
        ),
        100,
      );
      const good = hits.rows.filter(
        (r) =>
          known(r["LAST NAME"]) &&
          known(r["FIRST NAME"]) &&
          known(r["CITY/TOWN/VILLAGE OF DEPARTURE"]),
      );
      const step = Math.max(1, good.length / want);
      const take = Array.from(
        { length: Math.min(want, good.length) },
        (_, i) => good[Math.floor(i * step)]!,
      );
      console.log(`${town}: ${hits.total} in the file, took ${take.length}`);
      for (const row of take) picked.push({ list: n, rid: row.rid, row, cc });
    }
  }

  const ships = await manifests(picked.map((p) => p.row));
  const entries: ReadingRecord["entries"][] = LISTS.map(() => []);
  for (const { list, rid, row, cc } of picked)
    entries[list]!.push(passenger(LISTS[list]!.dt, rid, row, ships, cc));
  console.log(
    `${picked.length} passengers, ${entries.flat().filter((e) => !e.date).length} without an arrival date`,
  );
  await save(
    "us-passengers",
    [...docs, ...docs.flatMap((d, i) => readings(d, entries[i]!))],
    docs,
  );
}

if (import.meta.main) {
  const what = process.argv[2];
  if (!what || what === "passengers") await passengers();
  if (!what || what === "social-security") await socialSecurity();
}
