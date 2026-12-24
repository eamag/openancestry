// Answers that need the whole database, such as totals and the map. They are kept in the database and made
// again in the background once something has changed. Names of people do not belong here, except in the home page's circle, which goes when anyone is removed.
import { waitUntil } from "cloudflare:workers";

type Kept = { at: number; took: number; data: unknown };
const memory = new Map<string, Kept>();
const PART = 400_000;

/** Notes that records came in, and with `removed` that something was taken out or hidden. */
export async function touch(db: D1Database, removed = false) {
  const now = Date.now();
  const names = removed ? ["changed", "removed"] : ["changed"];
  await db.batch([
    ...(removed
      ? [db.prepare(`DELETE FROM snapshots WHERE name = 'circle'`)]
      : []),
    ...names.map((n) =>
      db
        .prepare(
          `INSERT OR REPLACE INTO snapshots (name, part, at, json) VALUES (?1, 0, ?2, '')`,
        )
        .bind(n, now),
    ),
  ]);
}

/**
 * The kept answer, or a new one if there is none. An old answer is still given while a new one is made.
 * The longer an answer takes to make, the longer it is kept: at least `age`, and 500 times as long as it took.
 * With `meanwhile`, nobody waits for the first answer either: that is given until there is one.
 */
export async function snapshot<T>(
  db: D1Database,
  name: string,
  make: () => Promise<T>,
  meanwhile?: T,
  age = 600_000,
): Promise<T> {
  const later = () =>
    waitUntil(
      begin(db, name)
        .then((ours) => (ours ? renew(db, name, make) : undefined))
        .catch((e) => console.error(name, e)),
    );
  const { results: stamps } = await db
    .prepare(
      `SELECT name, at FROM snapshots WHERE name IN ('changed', ?1) AND part = 0`,
    )
    .bind(name)
    .all<{ name: string; at: number }>();
  const at = stamps.find((s) => s.name === name)?.at;
  const changed = stamps.find((s) => s.name === "changed")?.at ?? 0;
  if (at === undefined) {
    if (meanwhile === undefined) return renew(db, name, make);
    later();
    return meanwhile;
  }
  let kept = memory.get(name);
  if (kept?.at !== at) {
    const { results } = await db
      .prepare(
        `SELECT at, took, json FROM snapshots WHERE name = ?1 ORDER BY part`,
      )
      .bind(name)
      .all<{ at: number; took: number; json: string }>();
    // Replaced or deleted between the two queries.
    if (!results.length || results.some((r) => r.at !== results[0]!.at))
      return renew(db, name, make);
    kept = {
      at: results[0]!.at,
      took: results[0]!.took,
      data: JSON.parse(results.map((r) => r.json).join("")),
    };
    memory.set(name, kept);
    if (memory.size > 200) memory.delete(memory.keys().next().value!);
  }
  if (changed >= at && Date.now() - at > Math.max(age, kept.took * 500))
    later();
  return kept.data as T;
}

/** Whether this request may make the answer. One in two minutes may, in all Workers together: many at once overload D1. */
async function begin(db: D1Database, name: string): Promise<boolean> {
  const { meta } = await db
    .prepare(
      `INSERT INTO snapshots (name, part, at, json) VALUES ('begun ' || ?1, 0, ?2, '')
      ON CONFLICT (name, part) DO UPDATE SET at = excluded.at WHERE at < excluded.at - 120000`,
    )
    .bind(name, Date.now())
    .run();
  return meta.changes > 0;
}

async function renew<T>(
  db: D1Database,
  name: string,
  make: () => Promise<T>,
): Promise<T> {
  const start = Date.now();
  const data = await make();
  const json = JSON.stringify(data);
  const took = Date.now() - start;
  const parts = Array.from({ length: Math.ceil(json.length / PART) }, (_, i) =>
    json.slice(i * PART, (i + 1) * PART),
  );
  // The time is that of the start: whatever changed since is not in it. If someone was removed meanwhile, it is not kept.
  await db.batch([
    db.prepare(`DELETE FROM snapshots WHERE name = ?1`).bind(name),
    ...parts.map((p, i) =>
      db
        .prepare(
          `INSERT INTO snapshots (name, part, at, took, json) SELECT ?1, ?2, ?3, ?4, ?5
      WHERE NOT EXISTS (SELECT 1 FROM snapshots WHERE name = 'removed' AND at >= ?3)`,
        )
        .bind(name, i, start, took, p),
    ),
  ]);
  return data;
}
