import { t } from "#lib/components/text.ts";
import { error } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import * as api from "#lib/server/api.ts";
import { parseAddress } from "#lib/records.ts";
import { written } from "#lib/components/dates.ts";
import { pageActions } from "../../../forms.server.ts";
import * as site from "#lib/server/site.ts";
import { field, type Field, type Reading } from "./fields.server.ts";
import type { Actions, PageServerLoad } from "./$types";

const entryKey = (id: string) =>
  id
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}/]+/gu, " ")
    .trim()
    .replace(/[ /]/g, "-");

const PERSON: [string, (p: any) => string | undefined][] = [
  ["name", (p) => p.name?.asWritten],
  ["sex", (p) => p.sex],
  ["age", (p) => p.age],
  ["birthDate", (p) => p.birthDate?.iso ?? p.birthDate?.asWritten],
  ["birthPlace", (p) => p.birthPlace?.name],
  ["deathDate", (p) => p.deathDate?.iso ?? p.deathDate?.asWritten],
  ["residence", (p) => p.residence?.name],
  ["status", (p) => p.status],
];
// Entries shown at once. open() gives 20, which is short for a printed list.
const AT_ONCE = 60;

const ENTRY: [string, (e: any) => string | undefined][] = [
  ["date", (e) => e.date?.iso ?? e.date?.asWritten],
  ["place", (e) => e.place?.name],
];

export const load: PageServerLoad = async ({ params, url }) => {
  const id = `${params.doc}/${params.page}`;
  const at = parseAddress(id);
  if (!at || at.page === undefined) error(404, "No page with that address.");
  const document = (await site.documents()).find((d) => d.id === params.doc);
  const only = url.searchParams.get("entry") ?? "";
  const offset = Math.max(Number(url.searchParams.get("offset")) || 0, 0);

  let data: any = null;
  try {
    const target = only ? `${id}/${only}` : id;
    data = await api.open(env.DB, { id: target, offset, comments: true });
    while (data.nextOffset && data.nextOffset < offset + AT_ONCE) {
      const more: any = await api.open(env.DB, {
        id: target,
        offset: data.nextOffset,
      });
      // The same readings, with their next entries.
      for (const r of data.readings)
        r.entries.push(
          ...(more.readings.find((x: any) => x.id === r.id)?.entries ?? []),
        );
      Object.assign(data.status, more.status);
      data.nextOffset = more.nextOffset;
    }
  } catch (e) {
    if (!(e instanceof api.ApiError)) throw e;
    if (!document) error(e.status === 404 ? 404 : e.status, e.message);
  }

  // Put the readings of the same entry and person side by side.
  type Found = {
    reader: string;
    model?: string;
    entry: any;
    person?: any;
    reading: string;
  };
  const entries = new Map<
    string,
    { key: string; id: string; found: Found[]; people: Map<string, Found[]> }
  >();
  const readings: {
    reader: string;
    index: boolean;
    complete?: boolean;
    image?: string;
    note?: string;
    empty: boolean;
  }[] = [];
  for (const r of data?.readings ?? []) {
    const tool = r.reader.name ?? r.reader.kind;
    const reader =
      r.publishedBy && r.publishedBy !== tool
        ? t("page.withTool", { who: r.publishedBy, tool })
        : tool;
    const model =
      r.reader.kind === "model" ? r.reader.name?.toLowerCase() : undefined;
    readings.push({
      reader,
      index: r.reader.kind === "index",
      complete: r.complete,
      image: r.image,
      note: r.note,
      empty: !r.entries.length,
    });
    for (const entry of r.entries) {
      const key = entryKey(entry.id);
      let e = entries.get(key);
      if (!e)
        entries.set(
          key,
          (e = { key, id: entry.id, found: [], people: new Map() }),
        );
      e.found.push({ reader, model, entry, reading: r.id });
      entry.people.forEach((person: any, i: number) => {
        const address =
          person.address ?? `withheld ${i} ${person.role}.${person.n ?? 1}`;
        const list = e.people.get(address) ?? [];
        list.push({ reader, model, entry, person, reading: r.id });
        e.people.set(address, list);
      });
    }
  }

  const subjects = [...entries.values()].flatMap((e) => [
    `${id}/${e.key}`,
    ...e.people.keys(),
  ]);
  const verdicts = subjects.length ? await site.verdicts(subjects) : [];
  const values = (
    found: Found[],
    read: (x: any) => string | undefined,
    of: "person" | "entry",
  ): Reading[] =>
    found.flatMap((f) => {
      const value = read(f[of]);
      return value === undefined
        ? []
        : [{ value: String(value), reader: f.reader, model: f.model }];
    });
  const present = (f: Field | undefined): f is Field => !!f;

  // A copy of an index is not a reading of the page, so it is not called one.
  const onlyIndex = readings.length > 0 && readings.every((r) => r.index);
  const honest = (status: string) =>
    onlyIndex && status === "read once" ? "index" : status;
  const dated = (f: Field, found: Found[], of: "person" | "entry"): Field => {
    const raw = found
      .map((x) => x[of]?.[f.field])
      .find((d) => (d?.iso ?? d?.asWritten) === f.value);
    return {
      ...f,
      status: honest(f.status),
      written: written(raw?.asWritten, raw?.iso),
    };
  };

  const view = [...entries.values()].map((e) => {
    const ekey = `${id}/${e.key}`;
    const first = e.found[0]!.entry;
    // A confirmation of one person as a whole says nothing about the entry's date and place.
    const about = verdicts.filter(
      (v) =>
        v.subject === ekey ||
        (e.people.has(v.subject) &&
          (v.field === "date" || v.field === "place")),
    );
    return {
      key: e.key,
      id: e.id,
      kind: first.kind as string,
      url: first.url as string | undefined,
      fields: ENTRY.map(([name, read]) =>
        field(name, values(e.found, read, "entry"), about),
      )
        .filter(present)
        .map((f) => dated(f, e.found, "entry")),
      texts: [
        ...new Set(e.found.map((f) => f.entry.text).filter(Boolean)),
      ] as string[],
      notes: [
        ...new Set(e.found.map((f) => f.entry.note).filter(Boolean)),
      ] as string[],
      people: [...e.people].map(([address, found]) => {
        const person = found[0]!.person;
        const base = {
          role: person.role as string,
          n: person.n as number | undefined,
          of: person.of as string | undefined,
          note: person.note as string | undefined,
        };
        if (found.some((f) => f.person.withheld))
          return { ...base, withheld: true as const };
        const rejected = found.every((f) => f.person.rejected)
          ? (person.rejected as string)
          : undefined;
        if (rejected) return { ...base, address, rejected };
        const mine = verdicts.filter((v) => v.subject === address);
        const fields = PERSON.map(([name, read]) =>
          field(
            name,
            values(found, read, "person"),
            mine,
            name === "name" ? data.status[address] : undefined,
          ),
        )
          .filter(present)
          .map((f) => dated(f, found, "person"));
        const latin = found.map((f) => f.person.name?.latin).find(Boolean) as
          string | undefined;
        const doubts = found.flatMap((f) => f.person.doubts ?? []) as {
          field: string;
          other: string[];
          note?: string;
        }[];
        return { ...base, address, latin, fields, doubts };
      }),
    };
  });

  const images = readings.map((r) => r.image).filter(Boolean) as string[];
  return {
    doc: params.doc,
    page: at.page,
    only,
    offset,
    nextOffset: (data?.nextOffset ?? null) as number | null,
    document: document ?? null,
    title: (document?.title ?? data?.document?.title ?? params.doc) as string,
    image: images[0] ?? null,
    readings,
    base: onlyIndex ? "index" : "read once",
    atOnce: AT_ONCE,
    entries: view,
    history: (data?.history ?? []) as any[],
    comments: (data?.comments ?? []) as any[],
  };
};

export const actions: Actions = pageActions;
