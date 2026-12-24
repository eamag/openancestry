import { error } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import * as api from "#lib/server/api.ts";
import { parseAddress } from "#lib/records.ts";
import * as site from "#lib/server/site.ts";
import { ancestors, years } from "#lib/server/tree.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params }) => {
  const id = params.mention;
  if (!parseAddress(id)?.role)
    error(404, "That is not the address of a person.");

  const cache = new Map<string, Promise<any>>();
  const open = (address: string) => {
    let found = cache.get(address);
    if (!found)
      cache.set(
        address,
        (found = api.open(env.DB, {
          id: address,
          comments: address === id,
        }) as Promise<any>),
      );
    return found;
  };

  let person: any;
  try {
    person = await open(id);
  } catch (e) {
    if (e instanceof api.ApiError) error(e.status, e.message);
    throw e;
  }
  if (!person.name)
    return {
      id,
      person: null,
      rejected: person.rejected as { name: string; reason?: string }[],
    };

  const tree = await ancestors(id, open);

  // Brothers and sisters: the other children of the parents.
  const mine = new Set<string>([
    id,
    ...person.mentions.map((m: any) => m.address),
  ]);
  const siblings = new Map<string, any>();
  for (const parent of person.family.parents) {
    for (const child of (await open(parent.id)).family.children)
      if (!mine.has(child.id)) siblings.set(child.id, child);
  }

  // Story: dated facts from the records, oldest first.
  const story = person.mentions
    .flatMap((m: any) => {
      const base = {
        address: m.address,
        document: m.document,
        source: m.source,
        role: m.role,
      };
      const born = m.fields.birthDate?.value;
      const died = m.fields.deathDate?.value;
      return [
        born && {
          ...base,
          what: "born",
          date: born,
          place: m.fields.birthPlace?.value,
        },
        died && { ...base, what: "died", date: died },
        {
          ...base,
          what: m.kind,
          date: m.fields.date?.value,
          place: m.fields.place?.value,
        },
      ].filter(Boolean);
    })
    .sort((a: any, b: any) =>
      String(a.date ?? "9999").localeCompare(String(b.date ?? "9999")),
    )
    // Several records often give the same birth date.
    .filter(
      (e: any, i: number, all: any[]) =>
        !["born", "died"].includes(e.what) ||
        all.findIndex((x) => x.what === e.what && x.date === e.date) === i,
    );

  const copies = await site.copied(
    person.mentions.map((m: any) => m.address.split("/")[0]),
  );
  const mentions = (person.mentions as any[]).map((m) => ({
    ...m,
    copied: copies.get(m.address.split("/")[0]) ?? null,
  }));
  const nameStatus =
    tree.status === "confirmed"
      ? "confirmed by a person"
      : tree.status === "disputed"
        ? "disputed"
        : (mentions[0]?.fields.name?.status ?? "read once");

  return {
    id,
    tree,
    story,
    rejected: [],
    person: {
      name: person.name as string,
      years: years(person),
      status:
        nameStatus === "read once" && mentions.every((m) => m.copied)
          ? "index"
          : (nameStatus as string),
      mentions,
      family: {
        ...(person.family as {
          parents: any[];
          spouses: any[];
          children: any[];
        }),
        siblings: [...siblings.values()],
      },
      links: person.links as any[],
      history: person.history as any[],
      comments: (person.comments ?? []) as any[],
    },
  };
};
