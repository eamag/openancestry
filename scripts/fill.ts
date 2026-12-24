// Collects records from open sources for hours, at the pace each site allows. Publishes nothing.
//   bun run fill [ireland] [netherlands] [usa] [--hours 9] [--out local/fill] [--try]
// Stop it whenever you like: the next run goes on where this one stopped.
// Load the result with: bun run load local/fill/*/*.jsonl
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import {
  clean,
  documentId,
  hideLiving,
  mentionAddress,
  saysUnknown,
  validateRecord,
  type DocumentRecord,
  type ReadingRecord,
} from "../src/lib/records.ts";
import { mayBeAlive } from "./import-ireland.ts";
import {
  doc,
  keepNoPages,
  known,
  LISTS,
  manifests,
  NEW_YORK,
  passenger,
  query,
  search,
} from "./import-us.ts";

type Entry = ReadingRecord["entries"][number];
type Row = Record<string, any>;

const args = process.argv.slice(2);
const option = (name: string) =>
  args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const TRY = args.includes("--try"); // one small step per source
const OUT = resolve(option("--out") ?? join(import.meta.dir, "../local/fill"));
const END = Date.now() + Number(option("--hours") ?? 9) * 3_600_000;
const UA = "Mozilla/5.0 (compatible; research-script)";
mkdirSync(OUT, { recursive: true });

// Two runs at once would ask each site twice as fast as it allows.
const LOCK = join(OUT, "running");
const running = existsSync(LOCK) ? Number(readFileSync(LOCK, "utf8")) : 0;
if (running) {
  let alive = true;
  try {
    process.kill(running, 0);
  } catch {
    alive = false;
  }
  if (alive) {
    console.log(
      `Already running (process ${running}). To watch it: tail -f ${join(OUT, "log.txt")}`,
    );
    process.exit(0);
  }
}
writeFileSync(LOCK, String(process.pid));
// A Mac must not fall asleep meanwhile.
if (process.platform === "darwin")
  Bun.spawn(["caffeinate", "-i", "-w", String(process.pid)], {
    stdio: ["ignore", "ignore", "ignore"],
  }).unref();

function log(source: string, text: string) {
  const line = `${new Date().toLocaleString("sv")} ${source}: ${text}`;
  console.log(line);
  appendFileSync(join(OUT, "log.txt"), line + "\n");
}

/** Where a source stands. Saved after every step, so nothing is asked for twice. */
function progress<T extends object>(source: string, start: T) {
  mkdirSync(join(OUT, source), { recursive: true });
  const file = join(OUT, source, "state.json");
  const state: T & { people: number; startedAt: string } = existsSync(file)
    ? JSON.parse(readFileSync(file, "utf8"))
    : { ...start, people: 0, startedAt: new Date().toISOString() };
  return { state, save: () => writeFileSync(file, JSON.stringify(state)) };
}

class Refused extends Error {}

/** One request at a time. A refusal ends the work on that site. A fault or "too many requests" gets longer and longer pauses. */
function site(source: string, gap: number) {
  let last = 0;
  return async (url: string): Promise<any> => {
    for (const minutes of [1, 5, 20, 60, 60, 0]) {
      await Bun.sleep(Math.max(0, last + gap - Date.now()));
      last = Date.now();
      let problem = "no answer";
      let wait = minutes * 60_000;
      try {
        const res = await fetch(url, {
          headers: { "User-Agent": UA },
          signal: AbortSignal.timeout(90_000),
        });
        if (res.ok) return await res.json();
        problem = `HTTP ${res.status}`;
        if (res.status < 500 && res.status !== 429) throw new Refused(problem);
        wait = Math.max(
          wait,
          Number(res.headers.get("retry-after")) * 1000 || 0,
        );
      } catch (e) {
        if (e instanceof Refused) throw e;
      }
      if (!minutes) throw new Refused(`${problem}, also after long pauses`);
      log(source, `${problem}, waiting ${Math.round(wait / 60_000)} min`);
      await Bun.sleep(wait);
    }
  };
}

/** Writes documents with their entries into one file. People who may be alive are left out first. */
function save(
  source: string,
  part: string,
  session: string,
  createdAt: string,
  sets: { document: DocumentRecord; entries: Entry[]; reader: string }[],
): number {
  const lines: string[] = [];
  let people = 0;
  for (const { document, entries, reader } of sets) {
    const records: any[] = [document];
    for (let i = 0; i < entries.length; i += 300) {
      const reading = hideLiving(
        {
          $type: "org.openancestry.reading",
          document: documentId(document.archive, document.reference),
          page: 0,
          complete: false,
          entries: entries.slice(i, i + 300),
          reader: { kind: "index", name: reader },
          createdAt,
        },
        document.yearTo,
      );
      records.push(reading);
    }
    for (let r of records) {
      let check = validateRecord(r, { document });
      if (!check.ok && r.entries) {
        // One odd row must not stop a run that nobody is watching.
        const kept = r.entries.filter(
          (e: Entry) => validateRecord({ ...r, entries: [e] }, { document }).ok,
        );
        log(
          source,
          `${part}: left out ${r.entries.length - kept.length} entries, ${check.errors[0]?.slice(0, 160)}`,
        );
        if (!kept.length) continue;
        r = { ...r, entries: kept };
        check = validateRecord(r, { document });
      }
      if (!check.ok)
        throw new Error(
          `Invalid record in ${part}: ${check.errors[0]?.slice(0, 160)}`,
        );
      people += (r.entries ?? [])
        .flatMap((e: Entry) => e.people ?? [])
        .filter((p: { name?: unknown }) => p.name).length;
      lines.push(JSON.stringify({ ...r, session }));
    }
  }
  const file = join(OUT, source, `${part}.jsonl`);
  writeFileSync(file + ".part", lines.join("\n") + "\n");
  renameSync(file + ".part", file);
  return people;
}

// A district can be called "Clogher/Ballyglass".
const slug = (s: string) => clean(s).replace(/[ /]+/g, "-");

// ---- Ireland: the 1926 census, CC BY 4.0. ----

const COUNTIES = [
  "Mayo",
  "Galway",
  "Kerry",
  "Donegal",
  "Clare",
  "Sligo",
  "Leitrim",
  "Roscommon",
];
const IRISH_ROLES: Record<string, string> = {
  head: "head",
  "head of family": "head",
  wife: "wife",
  husband: "husband",
  son: "son",
  daughter: "daughter",
};
const IRISH_ORDER = ["head", "wife", "husband", "son", "daughter", "member"];
/** Already in samples/ie-achill. */
const IRISH_SAMPLE = ["Dooniver", "Belfarsad"];

function household(rows: Row[]): Entry | undefined {
  const first = rows[0]!;
  const form = [
    ...new Set(rows.map((r) => String(r.aform_name ?? "")).filter(Boolean)),
  ].sort()[0];
  const counts: Record<string, number> = {};
  const relations: string[] = [];
  const people = rows
    .map((r) => ({
      r,
      written: r.relationship_to_head as string | null,
      role:
        IRISH_ROLES[
          String(
            r.updated_relationship_to_head ?? r.relationship_to_head ?? "",
          ).toLowerCase()
        ] ?? "member",
    }))
    .sort((a, b) => IRISH_ORDER.indexOf(a.role) - IRISH_ORDER.indexOf(b.role))
    .map(({ r, written, role }) => {
      const n = (counts[role] = (counts[role] ?? 0) + 1);
      const tag = n >= 2 ? { role, n } : { role };
      if (role === "member" && written)
        relations.push(`member ${n}: ${written}`);
      if (mayBeAlive(1926, r.updated_age)) return { ...tag, withheld: true };
      const asWritten = `${r.first_name ?? ""} ${r.surname ?? ""}`
        .replace(/\s+/g, " ")
        .trim();
      const sex = String(r.updated_sex ?? "").toLowerCase();
      return {
        ...tag,
        ...(asWritten && {
          name: {
            asWritten,
            ...(r.first_name && { given: r.first_name }),
            ...(r.surname && { surname: r.surname }),
          },
        }),
        ...(/[[\]?]/.test(asWritten) && {
          doubts: [
            {
              field: "name",
              other: [asWritten.replace(/[[\]?]/g, "")],
              note: "The index marks this as uncertain or illegible.",
            },
          ],
        }),
        ...((sex === "m" || sex === "f") && { sex }),
        age: String(r.updated_age),
        ...(r.birthplace_county && {
          birthPlace: { name: r.birthplace_county },
        }),
        ...(r.categorised_personal_occupation && {
          status: r.categorised_personal_occupation,
        }),
      };
    });
  if (!people.some((p) => "name" in p)) return undefined;
  const all = people.every((p) => !("withheld" in p));
  return {
    id: form ? form.replace(/\.pdf$/i, "") : `group-${first.image_group}`,
    kind: "census",
    date: { iso: "1926-04-18" },
    place: {
      name: `${first.townland}, ${first.ded}, ${first.county}`,
      country: "IE",
    },
    ...(form && {
      url: `https://nationalarchives.ie/collections/search-the-1926-census/view-1926-pdf/?doc=${encodeURIComponent(form)}`,
    }),
    ...(all &&
      relations.length && {
        note: `Relation to head, ${relations.join("; ")}.`.slice(0, 500),
      }),
    people: people.slice(0, 200),
  } as Entry;
}

async function ireland() {
  const request = site("ireland", 6000); // Crawl-delay in the site's robots.txt
  /** One search. The site can't show rows past 10,000, so larger ones are cut off there. */
  const get = async (
    county: string,
    filter: string,
    value: string,
    most = 10_000,
  ) => {
    const rows: Row[] = [];
    for (let count = 1; rows.length < Math.min(count, most);) {
      const q = new URLSearchParams({
        county,
        [filter]: value,
        limit: "1000",
        offset: String(rows.length),
      });
      const { results, meta } = await request(
        `https://c26-api.nationalarchives.ie/api/census/query_c26a?${q}`,
      );
      count = meta.count;
      if (!results.length) break;
      rows.push(...results);
    }
    return rows;
  };
  const { state, save: keep } = progress("ireland", {
    county: 0,
    districts: [] as string[],
    next: 0,
  });
  for (
    ;
    state.county < COUNTIES.length;
    state.county++, state.districts = [], state.next = 0
  ) {
    const county = COUNTIES[state.county]!;
    if (!state.districts.length) {
      // There is no list of districts, but every district has a Patrick or a Bridget.
      const rows = [
        ...(await get(county, "first_name", "Patrick", TRY ? 1000 : undefined)),
        ...(TRY ? [] : await get(county, "first_name", "Bridget")),
      ];
      state.districts = [
        ...new Set(rows.map((r) => r.ded as string).filter(Boolean)),
      ].sort();
      log("ireland", `${county}: ${state.districts.length} districts`);
      keep();
    }
    while (state.next < state.districts.length) {
      if (Date.now() > END) return;
      const ded = state.districts[state.next]!;
      const entries: Entry[] = [];
      for (const rows of Map.groupBy(await get(county, "ded", ded), (r) =>
        String(r.image_group),
      ).values()) {
        if (
          county === "Mayo" &&
          IRISH_SAMPLE.some((t) => String(rows[0]!.townland).includes(t))
        )
          continue;
        const entry = household(rows);
        if (entry && !entries.some((e) => e.id === entry.id))
          entries.push(entry);
      }
      if (entries.length) {
        state.people += save(
          "ireland",
          `${slug(county)}-${slug(ded)}`,
          `ie-1926-${slug(county)}`,
          state.startedAt,
          [
            {
              entries,
              reader: "National Archives of Ireland",
              document: {
                $type: "org.openancestry.document",
                title: `Census of Ireland 1926, County ${county}, ${ded}`,
                archive: "National Archives of Ireland",
                reference: `1926 census, County ${county}, DED ${ded}`,
                kind: "census",
                recordKinds: ["census"],
                yearFrom: 1926,
                yearTo: 1926,
                places: [{ name: `${ded}, ${county}`, country: "IE" }],
                sources: [
                  {
                    url: "https://nationalarchives.ie/collections/search-the-1926-census/",
                    kind: "index",
                    rights: "CC-BY-4.0",
                    access: "open",
                  },
                ],
                createdAt: state.startedAt,
              },
            },
          ],
        );
      }
      state.next++;
      keep();
      if (TRY || state.next % 20 === 0)
        log(
          "ireland",
          `${county}: ${state.next} of ${state.districts.length} districts, ${state.people} people in all`,
        );
      if (TRY) return;
    }
  }
  log("ireland", "all counties done");
}

// ---- Netherlands: civil registration of the Achterhoek from Open Archives (Gelders Archief, CC0) ----

const TOWNS: [name: string, lat: string, lon: string, wikidata: string][] = [
  ["Winterswijk", "51.9667", "6.7167", "Q72974"],
  ["Aalten", "51.9158", "6.5811", "Q593220"],
  ["Dinxperlo", "51.8667", "6.4833", "Q1226753"],
  ["Wisch", "51.9265", "6.4171", "Q33517681"],
  ["Lichtenvoorde", "51.9833", "6.5667", "Q684984"],
  ["Groenlo", "52.05", "6.6167", "Q72991"],
  ["Eibergen", "52.1", "6.65", "Q1025665"],
  ["Neede", "52.1333", "6.6167", "Q1350047"],
  ["Borculo", "52.1167", "6.5167", "Q1025685"],
  ["Ruurlo", "52.0883", "6.4499", "Q1025683"],
  ["Zelhem", "52.0067", "6.3486", "Q1616224"],
  ["Gendringen", "51.8733", "6.3764", "Q171268"],
  ["Vorden", "52.1", "6.3167", "Q1615554"],
  ["Steenderen", "52.0667", "6.1833", "Q285907"],
  ["Lochem", "52.1606", "6.4158", "Q16069637"],
];
/** Births and other people may be alive after these years, so nothing later is asked for. */
const DUTCH = {
  "BS Huwelijk": { kind: "marriage", word: "Marriages", to: 1925, step: 5 },
  "BS Geboorte": { kind: "birth", word: "Births", to: 1915, step: 2 },
  "BS Overlijden": { kind: "death", word: "Deaths", to: 1925, step: 2 },
} as const;
const JOBS = [
  ...TOWNS.map(([town]) => ({ town, type: "BS Huwelijk" as const })),
  ...["Winterswijk", "Aalten"].flatMap((town) =>
    (["BS Geboorte", "BS Overlijden"] as const).map((type) => ({ town, type })),
  ),
];
const DUTCH_ROLES: Record<
  string,
  { role: string; n?: number; of?: string; sex?: string }
> = {
  Kind: { role: "child" },
  Vader: { role: "father", sex: "m" },
  Moeder: { role: "mother", sex: "f" },
  Bruidegom: { role: "groom", sex: "m" },
  Bruid: { role: "bride", sex: "f" },
  "Vader van de bruidegom": { role: "father", n: 1, of: "groom", sex: "m" },
  "Moeder van de bruidegom": { role: "mother", n: 1, of: "groom", sex: "f" },
  "Vader van de bruid": { role: "father", n: 2, of: "bride", sex: "m" },
  "Moeder van de bruid": { role: "mother", n: 2, of: "bride", sex: "f" },
  Overledene: { role: "deceased" },
  "other:(ex-)partner": { role: "spouse" },
  Getuige: { role: "witness" },
};
const DUTCH_ORDER = [
  "child",
  "groom",
  "bride",
  "deceased",
  "father",
  "mother",
  "spouse",
  "witness",
  "other",
];
const PREFIX =
  /^(van|von|de|den|der|ter|ten|te|to|op|in|'t|aan|uit|vom|zu|zum|zur)$/i;

/** The list gives one string per person. The last word, with "te", "van der" and the like before it, is the family name. */
function dutchName(written: string) {
  const words = written.replace(/\s+/g, " ").trim().split(" ");
  if (saysUnknown(written)) return undefined; // such as "Nn Nn"
  let at = words.length - 1;
  while (at > 1 && PREFIX.test(words[at - 1]!)) at--;
  return {
    asWritten: words.join(" "),
    ...(at > 0 && {
      given: words.slice(0, at).join(" "),
      surname: words.slice(at).join(" "),
    }),
  };
}

async function netherlands() {
  const get = site("netherlands", 1000); // They allow four a second
  const { state, save: keep } = progress("netherlands", { job: 0, year: 1811 });
  for (; state.job < JOBS.length; state.job++, state.year = 1811) {
    const { town, type } = JOBS[state.job]!;
    const { kind, word, to, step } = DUTCH[type];
    while (state.year <= to) {
      if (Date.now() > END) return dutchLinks(state.startedAt);
      const last = Math.min(state.year + step - 1, to);
      const hits = new Map<string, Row[]>();
      for (let start = 0, found = 1; start < found; start += 100) {
        const q = new URLSearchParams({
          name: `* ${state.year}-${last}`,
          archive_code: "gld",
          eventplace: town,
          sourcetype: type,
          number_show: "100",
          start: String(start),
          sort: "4",
        });
        const r = (
          await get(`https://api.openarchieven.nl/1.1/records/search.json?${q}`)
        ).response;
        found = r.number_found ?? 0;
        for (const d of r.docs ?? [])
          hits.set(d.identifier, [...(hits.get(d.identifier) ?? []), d]);
        if (!r.docs?.length) break;
      }
      const entries: Entry[] = [];
      for (const [id, rows] of hits) {
        const { day, month, year } = rows[0]!.eventdate ?? {};
        if (!year || year < state.year || year > last) continue;
        const used = new Set<string>();
        const seen = new Set<string>();
        const people = rows.flatMap((d) => {
          const name = dutchName(String(d.personname ?? ""));
          if (!name || seen.has(d.pid)) return [];
          seen.add(d.pid);
          const {
            role,
            n: fixed,
            of,
            sex,
          } = DUTCH_ROLES[d.relationtype] ?? { role: "other" };
          // At a wedding parent 1 is the groom's and parent 2 the bride's, whatever the order in the list.
          let n = fixed ?? 1;
          while (used.has(`${role}.${n}`)) n += fixed ? 2 : 1;
          used.add(`${role}.${n}`);
          return [
            {
              role,
              ...(n > 1 && { n }),
              ...(of && { of }),
              name,
              ...(sex && { sex }),
            },
          ];
        });
        if (!people.length) continue;
        people.sort(
          (a, b) =>
            (a.n ?? 1) - (b.n ?? 1) ||
            DUTCH_ORDER.indexOf(a.role) - DUTCH_ORDER.indexOf(b.role),
        );
        const two = (x: number) => String(x).padStart(2, "0");
        entries.push({
          id: entries.some((e) => e.id === id.slice(0, 13).toLowerCase())
            ? id.toLowerCase()
            : id.slice(0, 13).toLowerCase(),
          kind,
          date: {
            iso: [year, month && two(month), month && day && two(day)]
              .filter(Boolean)
              .join("-"),
          },
          place: { name: town, country: "NL" },
          url: `https://www.openarchieven.nl/gld:${id}`,
          people,
        } as Entry);
      }
      if (entries.length) {
        const [, lat, lon, wikidata] = TOWNS.find(([t]) => t === town)!;
        state.people += save(
          "netherlands",
          `${slug(town)}-${kind}-${state.year}`,
          `nl-${slug(town)}-${kind}`,
          state.startedAt,
          [
            {
              entries,
              reader: "Open Archives",
              document: {
                $type: "org.openancestry.document",
                title: `${word} in ${town} ${state.year}-${last}, civil registration (index)`,
                archive: "Gelders Archief",
                reference: `Open Archives gld, ${type}, ${town}, ${state.year}-${last}`,
                kind: "dataset",
                recordKinds: [kind],
                yearFrom: state.year,
                yearTo: last,
                places: [{ name: town, country: "NL", lat, lon, wikidata }],
                languages: ["nl"],
                sources: [
                  {
                    url: "https://www.openarchieven.nl/datasets/gld",
                    kind: "index",
                    rights: "CC0-1.0",
                    access: "open",
                  },
                ],
                createdAt: state.startedAt,
              },
            },
          ],
        );
      }
      state.year += step;
      keep();
      if (TRY) return dutchLinks(state.startedAt);
    }
    log(
      "netherlands",
      `${word} in ${town} done, ${state.people} people in all`,
    );
  }
  dutchLinks(state.startedAt);
}

/**
 * Ties the parents named at a wedding to their own wedding: both full names (hers is the maiden name),
 * 16 to 50 years before the child's, and only one couple of these names in all the towns.
 */
function dutchLinks(createdAt: string) {
  const dir = join(OUT, "netherlands");
  const weddings: {
    address: (role: string, n?: number) => string;
    year: number;
    town: string;
    name: (role: string, n?: number) => string | undefined;
  }[] = [];
  for (const file of readdirSync(dir).filter((f) => f.includes("-marriage-"))) {
    for (const line of readFileSync(join(dir, file), "utf8")
      .split("\n")
      .filter((l) => l.includes(".reading"))) {
      const reading = JSON.parse(line) as ReadingRecord;
      for (const e of reading.entries) {
        const find = (role: string, n = 1) =>
          e.people?.find((p) => p.role === role && (p.n ?? 1) === n);
        weddings.push({
          year: Number(e.date!.iso!.slice(0, 4)),
          town: e.place!.name,
          address: (role, n) =>
            mentionAddress(reading.document, 0, e.id, role, n),
          name: (role, n) => {
            const p = find(role, n);
            return p?.name?.given && p.name.surname
              ? p.name.asWritten
              : undefined;
          },
        });
      }
    }
  }
  const couple = (a?: string, b?: string) =>
    a && b ? `${clean(a)}|${clean(b)}`.replaceAll("ij", "y") : "";
  const byCouple = Map.groupBy(weddings, (w) =>
    couple(w.name("groom"), w.name("bride")),
  );
  const lines: string[] = [];
  for (const w of weddings) {
    for (const n of [1, 2]) {
      const father = w.name("father", n),
        mother = w.name("mother", n);
      const key = couple(father, mother);
      const own = key ? (byCouple.get(key) ?? []) : [];
      const gap = own.length === 1 ? w.year - own[0]!.year : 0;
      if (gap < 16 || gap > 50) continue;
      const because = `${father} and ${mother}, parents at the wedding of ${w.year} in ${w.town}, have the same two full names as the couple married in ${own[0]!.town} in ${own[0]!.year}, ${gap} years earlier. No other couple with these names is in the marriage index of these towns. No ages were compared.`;
      const sides = [
        [w.address("father", n), own[0]!.address("groom")],
        [w.address("mother", n), own[0]!.address("bride")],
      ] as const;
      for (const [a, b] of sides) {
        lines.push(
          JSON.stringify({
            $type: "org.openancestry.link",
            a,
            b,
            relation: "same",
            certainty: "likely",
            because,
            evidence: sides.flat(),
            by: {
              kind: "model",
              name: "Claude Opus 5.6, rule in scripts/fill.ts",
            },
            session: "nl-parents-weddings",
            createdAt,
          }),
        );
      }
    }
  }
  if (lines.length)
    writeFileSync(join(dir, "links.jsonl"), lines.join("\n") + "\n");
  log(
    "netherlands",
    `${weddings.length} weddings, ${lines.length} links between parents and their own wedding`,
  );
}

// ---- USA: ship passengers from the National Archives, use "Unrestricted" ----

/** Town as the index writes it, and its country today. */
const FROM: Record<number, [string, string][]> = {
  3259: (
    "SUWALKI PL,LOMZA PL,WARSAW PL,WARSCHAU PL,BIALYSTOK PL,KRAKAU PL,CRACOW PL,TARNOW PL,KOWNO LT,WILNA LT,GRODNO BY,MINSK BY,ODESSA UA,KIEW UA,LEMBERG UA,CZERNOWITZ UA," +
    "RIGA LV,LIBAU LV,PRAGUE CZ,PRAG CZ,PILSEN CZ,BRUNN CZ,BUDAPEST HU,KASCHAU SK,AGRAM HR,FIUME HR,LAIBACH SI,VIENNA AT,WIEN AT,STOCKHOLM SE,GOTHENBURG SE,MALMO SE,LANGASJO SE,CHRISTIANIA NO,BERGEN NO,TRONDHJEM NO,STAVANGER NO," +
    "COPENHAGEN DK,AALBORG DK,AARHUS DK,HELSINGFORS FI,WASA FI,AMSTERDAM NL,ROTTERDAM NL,GRONINGEN NL,ZWOLLE NL,WINTERSWIJK NL,ANTWERP BE,GHENT BE"
  )
    .split(",")
    .map((x) => x.split(" ") as [string, string]),
  3160: (
    "DARMSTADT DE,OSNABRUCK DE,MAINZ DE,STUTTGART DE,HANNOVER DE,BREMEN DE,HAMBURG DE,BERLIN DE,CASSEL DE,FRANKFURT DE,MUNICH DE,NURNBERG DE,COLOGNE DE,TRIER DE,CARLSRUHE DE,MANNHEIM DE,HEIDELBERG DE,ULM DE,WURZBURG DE,BAMBERG DE," +
    "AUGSBURG DE,WORMS DE,GIESSEN DE,MARBURG DE,FULDA DE,OLDENBURG DE,MINDEN DE,MUNSTER DE,DETMOLD DE,KIEL DE,SCHWERIN DE,DRESDEN DE,LEIPZIG DE,STETTIN PL,DANZIG PL,BRESLAU PL,POSEN PL,BROMBERG PL,STRASSBURG FR,COLMAR FR,METZ FR,PARIS FR,BASEL CH,ZURICH CH,BERN CH,GENEVA CH"
  )
    .split(",")
    .map((x) => x.split(" ") as [string, string]),
  3280: "PALERMO,POTENZA,AVELLINO,LUCCA,NAPLES,NAPOLI,GENOA,SALERNO,CASERTA,CAMPOBASSO,COSENZA,CATANZARO,MESSINA,CATANIA,BARI,CHIETI,TORINO,UDINE,LAURENZANA,CORLEONE,CEFALU,AVIGLIANO,CALVELLO,VIGGIANO,MOLITERNO,CALITRI,TEORA"
    .split(",")
    .map((t) => [t, "IT"]),
  3300: "TRALEE,CASTLEBAR,SKIBBEREEN,DINGLE,KILLARNEY,LISTOWEL,BANTRY,WESTPORT,BALLINA,CLIFDEN,ENNIS,CORK,LIMERICK,GALWAY,SLIGO,DONEGAL,TIPPERARY,WATERFORD,KILKENNY,WEXFORD,DUBLIN,CAVAN,LEITRIM,ROSCOMMON,LONGFORD,MONAGHAN"
    .split(",")
    .map((t) => [t, "IE"]),
};

async function usa() {
  keepNoPages();
  const { state, save: keep } = progress("usa", { done: [] as string[] });
  const sample = new Set(
    [
      ...readFileSync(
        join(import.meta.dir, "../samples/us-passengers/records.jsonl"),
        "utf8",
      ).matchAll(/"id":"(\d+-\d+)"/g),
    ].map((m) => m[1]!),
  );
  // One town of each file in turn, so that every part of Europe is there early.
  const most = Math.max(...Object.values(FROM).map((t) => t.length));
  const jobs = Array.from({ length: most }, (_, i) =>
    LISTS.flatMap((list) =>
      FROM[list.dt]![i]
        ? [{ list, town: FROM[list.dt]![i]![0], cc: FROM[list.dt]![i]![1] }]
        : [],
    ),
  ).flat();
  const ships = new Map<string, any>();
  let faults = 0;
  // Towns that failed get a second turn at the end.
  for (const { list, town, cc } of [...jobs, ...jobs]) {
    const part = `${list.dt}-${slug(town)}`;
    if (state.done.includes(part)) continue;
    if (Date.now() > END) return;
    try {
      const hits = await search(
        query(
          list.dt,
          "GP44",
          [...list.columns],
          [{ col: list.columns[8], width: 30, value: town }],
        ),
        TRY ? 50 : 1000,
      );
      const rows = hits.rows.filter(
        (r) =>
          !sample.has(`${list.dt}-${r.rid}`) &&
          known(r["LAST NAME"]) &&
          known(r["FIRST NAME"]) &&
          known(r["CITY/TOWN/VILLAGE OF DEPARTURE"]),
      );
      if (rows.length) {
        await manifests(rows, ships);
        const name = town[0] + town.slice(1).toLowerCase();
        state.people += save(
          "usa",
          part,
          `us-passengers-${slug(town)}`,
          state.startedAt,
          [
            {
              entries: rows.map((r) => passenger(list.dt, r.rid, r, ships, cc)),
              reader: "NARA AAD",
              document: {
                ...doc(
                  `Passengers from ${name} to the USA`,
                  `NAID 229630476 ${list.title}, ${town}`,
                  `https://aad.archives.gov/aad/fielded-search.jsp?dt=${list.dt}&cat=GP44&tf=F&bc=,sl`,
                  "migration",
                  list.from,
                  list.to,
                ),
                places: [NEW_YORK],
                createdAt: state.startedAt,
              },
            },
          ],
        );
      }
      log(
        "usa",
        `${town}: ${rows.length} of ${hits.total} passengers, ${state.people} in all`,
      );
      state.done.push(part);
      keep();
      faults = 0;
    } catch (e) {
      const problem = e instanceof Error ? e.message : "error";
      if (/HTTP 4/.test(problem)) throw new Refused(problem);
      if (++faults === 9) throw new Refused(`${problem}, nine times in a row`);
      const minutes = Math.min(60, 2 ** faults);
      log("usa", `${town}: ${problem}, waiting ${minutes} min`);
      await Bun.sleep(minutes * 60_000);
    }
    if (TRY) return;
  }
  log("usa", "all towns done");
}

const SOURCES = { ireland, netherlands, usa };
const chosen = Object.keys(SOURCES).filter((s) =>
  args.includes(s),
) as (keyof typeof SOURCES)[];
await Promise.all(
  (chosen.length
    ? chosen
    : (Object.keys(SOURCES) as (keyof typeof SOURCES)[])
  ).map(async (name) => {
    log(name, "started");
    try {
      await SOURCES[name]();
      log(name, "stopped");
    } catch (e) {
      log(name, `STOPPED: ${e instanceof Error ? e.message : "error"}`);
    }
  }),
);
rmSync(LOCK, { force: true });
process.exit(0);
