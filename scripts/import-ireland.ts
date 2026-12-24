// Sample of two Achill townlands from the National Archives of Ireland census search API.
// bun scripts/import-ireland.ts            (uses samples/ie-achill/raw if present)
import { join } from "node:path";
import { clean, documentId, mentionAddress } from "../src/lib/records";

const OUT = join(import.meta.dir, "..", "samples", "ie-achill");
const RAW = join(OUT, "raw");
/** From Wikidata. The second is a townland inside the district, which has no point of its own. */
const POINTS: Record<string, { lat: string; lon: string; wikidata?: string }> =
  {
    Achill: { lat: "53.9589", lon: "-10.0389", wikidata: "Q631581" },
    "Currane Achill": { lat: "53.9155", lon: "-9.8973" },
  };
const ARCHIVE = "National Archives of Ireland";
const SITE = "https://nationalarchives.ie/collections";
const UA = "Mozilla/5.0 (compatible; research-script)";
const TOWNLANDS = ["Dooniver", "Belfarsad"];
export const YEARS = [1901, 1911, 1926] as const;
const CENSUS_NIGHT: Record<number, string> = {
  1901: "1901-03-31",
  1911: "1911-04-02",
  1926: "1926-04-18",
};
const SESSION = "import-ireland";
const NOW_YEAR = new Date().getUTCFullYear();

/** docs/records.md rules 2 and 4. */
export const mayBeAlive = (year: number, age: number | null) =>
  year - (age ?? 0) >= NOW_YEAR - 60;

type Row = Record<string, any>;

async function fetchRows(year: number, townland: string): Promise<Row[]> {
  const file = Bun.file(join(RAW, `${year}-${townland.toLowerCase()}.json`));
  if (await file.exists()) return file.json();
  const base =
    year === 1926
      ? "https://c26-api.nationalarchives.ie/api/census/query_c26a?"
      : `https://api-census.nationalarchives.ie/census/query?census_year=${year}&`;
  const delay = year === 1926 ? 6000 : 1100; // Crawl-delay in each host's robots.txt
  const rows: Row[] = [];
  for (let offset = 0; ; offset += 100) {
    await Bun.sleep(delay);
    const res = await fetch(
      `${base}county=Mayo&townland__icontains=${townland}&limit=100&offset=${offset}`,
      { headers: { "User-Agent": UA } },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${res.url}`);
    const body = (await res.json()) as {
      results: Row[];
      meta: { count: number };
    };
    rows.push(...body.results);
    if (!body.results.length || rows.length >= body.meta.count) {
      if (rows.length !== body.meta.count)
        throw new Error(
          `${year} ${townland}: got ${rows.length} of ${body.meta.count}`,
        );
      break;
    }
  }
  // Names of people who may be alive are dropped before anything touches the disk.
  if (year === 1926)
    for (const r of rows)
      if (mayBeAlive(year, r.updated_age))
        for (const k of Object.keys(r))
          if (
            ![
              "image_group",
              "aform_name",
              "a_id",
              "county",
              "townland",
              "ded",
              "relationship_to_head",
              "updated_relationship_to_head",
              "updated_age",
            ].includes(k)
          )
            delete r[k];
  await Bun.write(file, JSON.stringify(rows));
  return rows;
}

export { documentId };
export const mention = (doc: string, entry: string, role: string, n?: number) =>
  mentionAddress(doc, 0, entry, role, n);

const ROLES: Record<string, string> = {
  head: "head",
  "head of family": "head",
  wife: "wife",
  husband: "husband",
  son: "son",
  daughter: "daughter",
};
const ROLE_WORDS: Record<string, string> = {
  head: "head of the household",
  wife: "wife of the head",
  husband: "husband of the head",
  son: "son of the head",
  daughter: "daughter of the head",
  member: "another member of the household",
};
const ORDER = ["head", "wife", "husband", "son", "daughter", "member"];

interface Candidate {
  mention: string;
  year: number;
  townland: string;
  house: string;
  given: string;
  surname: string;
  sex: string;
  age: number;
  role: string;
  name: string;
  form: string;
}

export function build(data: Map<string, Row[]>, createdAt: string) {
  const documents = new Map<string, Row>();
  const readings = new Map<string, Row>();
  const candidates: Candidate[] = [];
  for (const year of YEARS) {
    const households = new Map<string, Row[]>();
    for (const t of TOWNLANDS)
      for (const r of data.get(`${year} ${t}`) ?? []) {
        const key = String(r.image_group);
        households.set(key, [...(households.get(key) ?? []), r]);
      }
    const used = new Set<string>();
    for (const rows of households.values()) {
      rows.sort((a, b) => (a.a_id ?? a.id) - (b.a_id ?? b.id));
      const first = rows[0]!;
      const ded: string = first.ded;
      const reference = `${year} census, County Mayo, DED ${ded}`;
      const doc = documentId(ARCHIVE, reference);
      if (!documents.has(doc)) {
        documents.set(doc, {
          $type: "org.openancestry.document",
          title: `Census of Ireland ${year}, County Mayo, ${ded} (townlands ${TOWNLANDS.join(" and ")} only)`,
          archive: ARCHIVE,
          reference,
          kind: "census",
          recordKinds: ["census"],
          yearFrom: year,
          yearTo: year,
          places: [
            { name: `${ded}, Mayo`, country: "IE", ...(POINTS[ded] ?? {}) },
          ],
          sources: [
            {
              url:
                year === 1926
                  ? `${SITE}/search-the-1926-census/`
                  : `${SITE}/search-the-census/`,
              kind: "index",
              rights: "CC-BY-4.0",
              access: "open",
            },
          ],
          session: SESSION,
          createdAt,
        });
        readings.set(doc, {
          $type: "org.openancestry.reading",
          document: doc,
          page: 0,
          entries: [],
          reader: { kind: "index", name: ARCHIVE },
          session: SESSION,
          createdAt,
        });
      }
      const forms: string[] =
        year === 1926
          ? [
              ...new Set(
                rows.map((r) => String(r.aform_name ?? "")).filter(Boolean),
              ),
            ].sort()
          : (first.images ?? [])
              .filter((i: Row) => i.form === "Form A")
              .map((i: Row) => String(i.id))
              .sort();
      const form = forms[0];
      const id = form
        ? form.replace(/\.pdf$/i, "")
        : `group-${first.image_group}`;
      if (used.has(id)) throw new Error(`Two households share form ${id}`);
      used.add(id);

      const counts: Record<string, number> = {};
      const relations: string[] = [];
      const people = rows
        .map((r) => {
          const written: string | null =
            (year === 1926 ? r.relationship_to_head : r.relation_to_head) ||
            null;
          const known: string =
            (year === 1926
              ? r.updated_relationship_to_head
              : r.relation_to_head_updated) ||
            written ||
            "";
          return { r, written, role: ROLES[known.toLowerCase()] ?? "member" };
        })
        .sort((a, b) => ORDER.indexOf(a.role) - ORDER.indexOf(b.role))
        .map(({ r, written, role }) => {
          const n = (counts[role] = (counts[role] ?? 0) + 1);
          const tag = n >= 2 ? { role, n } : { role };
          const age: number | null =
            (year === 1926 ? r.updated_age : r.age) ?? null;
          if (role === "member" && written)
            relations.push(`member ${n}: ${written}`);
          if (mayBeAlive(year, age)) return { ...tag, withheld: true };
          const given: string =
            (year === 1926 ? r.first_name : r.firstname) ?? "";
          const surname: string = r.surname ?? "";
          const sex = String(
            (year === 1926 ? r.updated_sex : r.sex) ?? "",
          ).toLowerCase();
          const born: string | null =
            year === 1926
              ? (r.birthplace_county ?? null)
              : (r.birthplace ?? null);
          const work: string | null =
            year === 1926
              ? (r.categorised_personal_occupation ?? null)
              : (r.occupation ?? null);
          const asWritten = `${given} ${surname}`.trim();
          if (given && surname && age != null)
            candidates.push({
              mention: mention(doc, id, role, n),
              year,
              townland: first.townland.toLowerCase().startsWith("bel")
                ? "Belfarsad"
                : "Dooniver",
              house: `${doc}/${id}`,
              form: id,
              given,
              surname,
              sex,
              age,
              role,
              name: asWritten,
            });
          return {
            ...tag,
            ...(asWritten && {
              name: {
                asWritten,
                ...(given && { given }),
                ...(surname && { surname }),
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
            ...(age != null && { age: String(age) }),
            ...(born && { birthPlace: { name: born } }),
            ...(work && { status: work }),
          };
        });
      const notes = [
        first.house_number ? `House ${first.house_number}.` : "",
        forms.length > 1
          ? `Further household forms: ${forms
              .slice(1)
              .map((f) => f.replace(/\.pdf$/i, ""))
              .join(", ")}.`
          : "",
        relations.length ? `Relation to head, ${relations.join("; ")}.` : "",
        year === 1926
          ? "Occupation and birthplace are the Archives' standardised values."
          : "",
      ]
        .filter(Boolean)
        .join(" ");
      readings.get(doc)!.entries.push({
        id,
        kind: "census",
        date: { iso: CENSUS_NIGHT[year] },
        place: { name: `${first.townland}, ${ded}, Mayo`, country: "IE" },
        ...(form && {
          url:
            year === 1926
              ? `${SITE}/search-the-1926-census/view-1926-pdf/?doc=${encodeURIComponent(form)}`
              : `${SITE}/search-the-census/view-pdf/?doc=${encodeURIComponent(form)}`,
        }),
        ...(notes &&
          !people.some((p) => "withheld" in p) && {
            note: notes.slice(0, 500),
          }),
        people,
      });
    }
  }
  const links = link(candidates, createdAt);
  return [...documents.values(), ...readings.values(), ...links];
}

const GIVEN: Record<string, string> = {
  pat: "patrick",
  paddy: "patrick",
  patk: "patrick",
  biddy: "bridget",
  bridgid: "bridget",
  brigid: "bridget",
  bidelia: "bridget",
  maggie: "margaret",
  kate: "catherine",
  katie: "catherine",
  katherine: "catherine",
  cathrine: "catherine",
  ann: "anne",
  anna: "anne",
  annie: "anne",
  michl: "michael",
  thos: "thomas",
  jno: "john",
  jas: "james",
};
const given = (s: string) => {
  const g = clean(s).split(" ")[0]!;
  return GIVEN[g] ?? g;
};
const surname = (s: string) =>
  clean(s)
    .replace(/^o /, "")
    .replace(/^(mc|mac) ?/, "mc")
    .replace(/ /g, "");

/** Same townland, sex, first name and surname, and an age that fits. Ages drift, adults' most. */
function fits(a: Candidate, b: Candidate): boolean {
  if (a.townland !== b.townland || a.sex !== b.sex) return false;
  if (
    given(a.given) !== given(b.given) ||
    surname(a.surname) !== surname(b.surname)
  )
    return false;
  const off = b.age - a.age - (b.year - a.year);
  return Math.abs(off) <= (a.age < 16 ? 3 : 8);
}

export function link(all: Candidate[], createdAt: string): Row[] {
  const out: Row[] = [];
  for (const [y1, y2] of [
    [1901, 1911],
    [1911, 1926],
  ] as const) {
    const early = all.filter((c) => c.year === y1),
      late = all.filter((c) => c.year === y2);
    // One candidate in each direction, over the whole townland.
    const pairs = early.flatMap((a) => {
      const m = late.filter((b) => fits(a, b));
      return m.length === 1 && early.filter((x) => fits(x, m[0]!)).length === 1
        ? [[a, m[0]!] as const]
        : [];
    });
    for (const [a, b] of pairs) {
      // A name and an age are not enough in Achill: someone else from the same house must match too.
      const others = pairs.filter(
        ([x, y]) => x !== a && x.house === a.house && y.house === b.house,
      );
      if (!others.length) continue;
      const gap = y2 - y1,
        grown = b.age - a.age;
      const shown = others
        .slice(0, 4)
        .map(
          ([x, y]) =>
            `${x.name} (${x.age}, then ${y.name === x.name ? "" : y.name + " "}${y.age})`,
        );
      const more =
        others.length > shown.length
          ? ` and ${others.length - shown.length} more`
          : "";
      const spelling =
        a.name === b.name
          ? ""
          : ` "${a.name}" and "${b.name}" are read as spellings or short forms of one name.`;
      const because =
        `Census of ${y1}, townland ${a.townland}, Achill: ${a.name}, age ${a.age}, ${ROLE_WORDS[a.role]} (household form ${a.form}). ` +
        `Census of ${y2}, same townland: ${b.name}, age ${b.age}, ${ROLE_WORDS[b.role]} (household form ${b.form}).${spelling} ` +
        `The censuses are ${gap} years apart and the stated age rose by ${grown}; ages in Irish censuses are often a few years out. ` +
        `No one else of that sex with a fitting name and a recorded age is in this townland in either year. ` +
        `Also matched between the same two households: ${shown.join(", ")}${more}. ` +
        `This is an inference from names, ages and household members, not something either record states.`;
      out.push({
        $type: "org.openancestry.link",
        a: a.mention,
        b: b.mention,
        relation: "same",
        certainty: "likely",
        because: because.slice(0, 1000),
        evidence: [
          a.mention,
          b.mention,
          ...others.flatMap(([x, y]) => [x.mention, y.mention]),
        ].slice(0, 30),
        by: {
          kind: "model",
          name: "Claude Sonnet 5.6, rule in scripts/import-ireland.ts",
        },
        session: SESSION,
        createdAt,
      });
    }
  }
  return out;
}

if (import.meta.main) {
  const data = new Map<string, Row[]>();
  for (const year of YEARS)
    for (const t of TOWNLANDS)
      data.set(`${year} ${t}`, await fetchRows(year, t));
  const file = Bun.file(join(OUT, "records.jsonl"));
  const createdAt = (await file.exists())
    ? JSON.parse((await file.text()).split("\n")[0]!).createdAt
    : new Date().toISOString();
  const records = build(data, createdAt);
  await Bun.write(
    file,
    records.map((r) => JSON.stringify(r)).join("\n") + "\n",
  );
  for (const year of YEARS) {
    const docs = new Set(
      records
        .filter((r) => r.$type.endsWith(".document") && r.yearTo === year)
        .map((r) => documentId(ARCHIVE, r.reference)),
    );
    const entries = records
      .filter((r) => r.$type.endsWith(".reading") && docs.has(r.document))
      .flatMap((r) => r.entries);
    const people = entries.flatMap((e) => e.people);
    console.log(
      year,
      "documents",
      docs.size,
      "households",
      entries.length,
      "people",
      people.length,
      "withheld",
      people.filter((p) => p.withheld).length,
      "no form",
      entries.filter((e) => !e.url).length,
    );
  }
  console.log("links", records.filter((r) => r.$type.endsWith(".link")).length);
}
