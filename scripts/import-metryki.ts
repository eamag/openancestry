// Readings from Otwarte metryki (CC0), https://github.com/freezer3/otwarte-metryki
//   bun scripts/import-metryki.ts <clone of their repository>
//   bun scripts/load.ts local/metryki/records.jsonl
// Names are their Polish forms; the words of the register go into `text`.
import { join, resolve } from "node:path";
import {
  clean,
  documentId,
  hideLiving,
  validateRecord,
} from "../src/lib/records.ts";
import type { DocumentRecord, ReadingRecord } from "../src/lib/records.ts";

const source = resolve(process.argv[2] ?? "");
const out = resolve(import.meta.dir, "../local/metryki/records.jsonl");
const REPO = "https://github.com/freezer3/otwarte-metryki";
const SESSION = "otwarte-metryki-2026-12-26";

/** Their role, ours, and whose relative in a marriage. */
const ROLES: Record<string, [string, string?]> = {
  dziecko: ["child"],
  ojciec: ["father"],
  matka: ["mother"],
  chrzestny: ["godparent"],
  chrzestna: ["godparent"],
  asysta: ["witness"],
  świadek: ["witness"],
  "pan młody": ["groom"],
  "panna młoda": ["bride"],
  "ojciec pana młodego": ["father", "groom"],
  "matka pana młodego": ["mother", "groom"],
  "ojciec panny młodej": ["father", "bride"],
  "matka panny młodej": ["mother", "bride"],
  zmarły: ["deceased"],
  zmarła: ["deceased"],
  syn: ["son"],
  córka: ["daughter"],
  żona: ["wife"],
  mąż: ["husband"],
  zgłaszający: ["informant"],
  ksiądz: ["other"],
};

const UNKNOWN = /^(nieznan|niewiadom)[a-zęąó]*$|^[?.…[\] -]+$/i;

/** Books from Ukrainian archives, written in the Julian calendar. */
function gregorian(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + (iso >= "1900-02-29" ? 13 : 12));
  return d.toISOString().slice(0, 10);
}

const lines: string[] = [];
const refused: Record<string, number> = {};
const count = { documents: 0, readings: 0, entries: 0, people: 0, hidden: 0 };

const books = [...new Bun.Glob("ksiegi/*/ksiega.json").scanSync(source)].sort();
for (const path of books) {
  const folder = join(source, path, "..");
  const pages = [...new Bun.Glob("odczyt/*.json").scanSync(folder)].sort();
  if (!pages.length) continue;
  const book = await Bun.file(join(source, path)).json();
  const polish = Boolean(book.jednostka);
  const country = polish ? "PL" : "UA";
  const scans: string[] = polish
    ? (await Bun.file(join(folder, "skany.tsv")).text()).split(/\s+/)
    : [];
  const readings = await Promise.all(
    pages.map((p) => Bun.file(join(folder, p)).json()),
  );
  const kinds = new Set<string>(
    readings.flatMap((r) => r.wpisy.map((w: { typ: string }) => w.typ)),
  );
  const archive = polish ? book.archiwum : "ДАХмО";
  const reference = polish
    ? book.sygnatura
    : String(book.sygnatura).replaceAll("-", "/");
  const today = String(book.parafia_dzis).split(",")[0]!;
  const document = {
    $type: "org.openancestry.document",
    title: `${book.parafia}, ${book.rok}${book.do_roku ? `-${book.do_roku}` : ""}`,
    archive,
    reference,
    aliases: [book.plik, polish ? "" : book.archiwum].filter(
      (a) => a && a.length <= 200,
    ),
    kind: "book",
    recordKinds: [...kinds].map(
      (k) => ({ U: "birth", M: "marriage", Z: "death" })[k]!,
    ),
    yearFrom: book.rok,
    yearTo: book.do_roku || book.rok,
    // Also under the Polish name, which is how people look for it.
    places: [...new Set([today, String(book.parafia).split(",")[0]!])].map(
      (name) => ({ name, country }),
    ),
    pages: book.stron,
    sources: [
      {
        url: polish
          ? `https://www.szukajwarchiwach.gov.pl/jednostka/-/jednostka/${book.jednostka}`
          : `https://commons.wikimedia.org/entity/M${book.commons_id}`,
        kind: "scan",
        rights: "PDM-1.0",
        access: "open",
      },
      {
        url: `${REPO}/tree/main/ksiegi/${book.id}`,
        kind: "index",
        rights: "CC0-1.0",
        access: "open",
      },
    ],
    session: SESSION,
    createdAt: `${readings[0].czytal.dnia}T00:00:00Z`,
  } as unknown as DocumentRecord;
  const checked = validateRecord(document);
  if (!checked.ok) throw new Error(`${book.id}: ${checked.errors.join(" ")}`);
  lines.push(JSON.stringify(document));
  count.documents++;
  const id = documentId(archive, reference);

  for (const [i, file] of readings.entries()) {
    const page: number = file.strony[0];
    const used = new Set<string>();
    const entries = file.wpisy.map((w: any, line: number) => {
      // A number like "-" or "[...]" is not one; "12" and "12." are the same one.
      const number = clean(w.nr ?? "") ? w.nr : `r${line + 1}`;
      let entry = number;
      for (let n = 2; used.has(clean(entry)); n++) entry = `${number} ${n}`;
      used.add(clean(entry));
      const seen: Record<string, number> = {};
      const people = w.osoby.map((o: string[]) => {
        const [theirs, given, surname, maiden, age, status, place] = o;
        const [role, of] = ROLES[theirs!] ?? ["other"];
        const n = (seen[role] = (seen[role] ?? 0) + 1);
        const written = [given, surname, maiden && `z d. ${maiden}`]
          .filter(Boolean)
          .join(" ");
        const state = theirs === "ksiądz" ? "ksiądz" : status;
        return {
          role,
          ...(n > 1 && { n }),
          ...(of && { of }),
          ...(written &&
            !UNKNOWN.test(written) && {
              name: {
                asWritten: written,
                ...(given && { given }),
                ...((maiden || surname) && { surname: maiden || surname }),
              },
            }),
          ...(age && { age }),
          ...(state && { status: state }),
          ...(place && { residence: { name: place } }),
        };
      });
      const day: string = w.data || w.data_aktu || "";
      const iso = /^\d{4}(-\d\d){0,2}$/.test(day) ? day : "";
      const text = w.tekst.filter(Boolean).join("\n");
      return {
        id: entry,
        // Civil registers record a birth, church books a baptism.
        kind:
          w.typ === "M"
            ? "marriage"
            : w.typ === "Z"
              ? "death"
              : polish
                ? "birth"
                : "baptism",
        ...(iso && {
          date:
            !polish && iso.length === 10
              ? { iso: gregorian(iso), calendar: "julian" }
              : { iso },
        }),
        ...(w.miejsce && { place: { name: w.miejsce, country } }),
        ...(w.uwagi && { note: w.uwagi.slice(0, 500) }),
        ...(text && text.length <= 3000 && { text }),
        people,
      };
    });
    const reading = hideLiving(
      {
        $type: "org.openancestry.reading",
        document: id,
        page,
        image: polish
          ? `https://www.szukajwarchiwach.gov.pl/skan/-/skan/${scans[page - 1]}`
          : `https://commons.wikimedia.org/w/index.php?curid=${book.commons_id}&page=${page}`,
        entries,
        ...(!entries.length && {
          note: (file.inne || "No entries on this page").slice(0, 300),
        }),
        reader: {
          kind: "index",
          name: `Otwarte metryki (${file.czytal.model})`,
        },
        session: SESSION,
        createdAt: `${file.czytal.dnia}T00:00:00Z`,
      } as unknown as ReadingRecord,
      document.yearTo,
    );
    const ok = validateRecord(reading, { document });
    if (!ok.ok) {
      const why = `${book.id}/${pages[i]}: ${ok.errors[0]}`;
      refused[why] = 1;
      continue;
    }
    lines.push(JSON.stringify(reading));
    count.readings++;
    count.entries += reading.entries.length;
    for (const e of reading.entries)
      for (const p of e.people ?? [])
        p.withheld ? count.hidden++ : count.people++;
  }
}
await Bun.write(out, lines.join("\n") + "\n");
console.log(count, "refused:", Object.keys(refused).length);
for (const why of Object.keys(refused).slice(0, 20)) console.log("  " + why);
