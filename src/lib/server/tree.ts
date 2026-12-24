import type { FanPerson, FanStatus } from "#lib/fan.ts";

type Open = (address: string) => Promise<any>;

const value = (p: any, name: string): string | undefined =>
  p.mentions.map((m: any) => m.fields[name]?.value).find(Boolean);
const status = (p: any): FanStatus => {
  const all = p.mentions.map((m: any) => m.fields.name?.status);
  return all.includes("disputed")
    ? "disputed"
    : all.includes("confirmed by a person")
      ? "confirmed"
      : "unconfirmed";
};
export const years = (p: any) => {
  const born = value(p, "birthDate")?.match(/\d{4}/)?.[0];
  const died = value(p, "deathDate")?.match(/\d{4}/)?.[0];
  return born && died
    ? `${born}–${died}`
    : born
      ? `b. ${born}`
      : died
        ? `d. ${died}`
        : undefined;
};

/** Ancestors, five generations. A parent whose sex no record gives is listed in the family, not guessed into the chart. */
export async function ancestors(id: string, open: Open): Promise<FanPerson> {
  async function chart(
    address: string,
    depth: number,
    above: Set<string>,
  ): Promise<FanPerson> {
    const p = await open(address);
    const node: FanPerson = {
      id: address,
      name: p.name,
      years: years(p),
      status: status(p),
    };
    if (depth >= 5) return node;
    const seen = new Set([...above, ...p.mentions.map((m: any) => m.address)]);
    // Both parents at once: each person takes several trips to the database.
    const found: (
      { side: "father" | "mother"; person: FanPerson } | undefined
    )[] = await Promise.all(
      p.family.parents
        .filter((parent: any) => !seen.has(parent.id))
        .map(async (parent: any) => {
          const role = parent.id.split("/")[3]?.split(".")[0];
          const sex =
            role === "father"
              ? "m"
              : role === "mother"
                ? "f"
                : value(await open(parent.id), "sex")?.toLowerCase()[0];
          const side =
            sex === "m" ? "father" : sex === "f" ? "mother" : undefined;
          return side
            ? { side, person: await chart(parent.id, depth + 1, seen) }
            : undefined;
        }),
    );
    for (const one of found) {
      if (!one) continue;
      const there = node[one.side];
      if (there) there.status = "disputed";
      else node[one.side] = one.person;
    }
    return node;
  }
  return chart(id, 0, new Set());
}
