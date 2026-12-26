// Loads samples/*/records.jsonl into the local D1. Running it twice adds nothing.
//   bun scripts/load.ts [--remote] [files...]
import { join, resolve } from "node:path";
import {
  claimsOf,
  fingerprint,
  hashOf,
  statementsFor,
  typeOf,
  uriFor,
  type Param,
  type Rec,
} from "../src/lib/server/db.ts";
import {
  clean,
  documentId,
  hideLiving,
  mentionAddress,
  parseAddress,
  validateRecord,
  type DocumentRecord,
  type ReadingRecord,
} from "../src/lib/records.ts";

const root = resolve(import.meta.dir, "..");
// --remote loads into the live database instead of the one on this computer.
const where = process.argv.includes("--remote")
  ? ["--remote", "--yes"]
  : ["--local", "--persist-to", join(root, ".cloudflare/state")];
const DB_ID = /id: "([0-9a-f-]{36})"/.exec(
  await Bun.file(join(root, "cloudflare.config.ts")).text(),
)![1];
const config = join(root, "local/wrangler.load.json");
await Bun.write(
  config,
  JSON.stringify({
    name: "openancestry-load",
    compatibility_date: "2026-12-01",
    d1_databases: [
      { binding: "DB", database_name: "openancestry", database_id: DB_ID },
    ],
  }),
);

function wrangler(...args: string[]): string {
  const run = Bun.spawnSync(
    [
      join(root, "node_modules/.bin/wrangler"),
      "d1",
      "execute",
      "DB",
      ...where,
      "--config",
      config,
      "--json",
      ...args,
    ],
    { cwd: root, env: { ...process.env, CI: "1" } },
  );
  // Wrangler's own messages can quote the statement, so only the start of one line is shown.
  if (run.exitCode !== 0) {
    const reason =
      /(SQLITE_\w+|no such table[^"\n]{0,40}|too (long|big))/i.exec(
        `${run.stderr}${run.stdout}`,
      )?.[0];
    throw new Error(
      `wrangler failed (${reason ?? "see its log"}). Did you run \`bun run db:migrate\` first?`,
    );
  }
  return run.stdout.toString();
}

// People reported as possibly alive are never loaded again.
const answer = wrangler("--command", "SELECT fp FROM suppressed");
const suppressed = new Set<string>(
  JSON.parse(answer.slice(answer.indexOf("[")))[0].results.map(
    (r: { fp: string }) => r.fp,
  ),
);

const given = process.argv.slice(2).filter((a: string) => a !== "--remote");
const files = given.length
  ? given.map((f: string) => resolve(f))
  : [
      ...new Bun.Glob("samples/*/records.jsonl").scanSync({
        cwd: root,
        absolute: true,
      }),
    ].sort();
const records: { record: Rec; at: string }[] = [];
const rejected: string[] = [];
for (const file of files) {
  const name = file.startsWith(root) ? file.slice(root.length + 1) : file;
  (await Bun.file(file).text()).split("\n").forEach((line, i) => {
    if (!line.trim()) return;
    const at = `${name}:${i + 1}`;
    try {
      // Files collected before the record types got their final name.
      records.push({
        record: JSON.parse(
          line.replaceAll('"cc.opengenealogy.', '"org.openancestry.'),
        ),
        at,
      });
    } catch {
      rejected.push(`${at}: not valid JSON`);
    }
  });
}

const rank = (r: Rec) =>
  ({ document: 0, reading: 1, verdict: 3 })[
    String(r.$type).split(".").at(-1)!
  ] ?? 2;
records.sort((a, b) => rank(a.record) - rank(b.record));

const documents = new Map<string, DocumentRecord>();
const mentions: { address: string; norm: string; uri: string }[] = [];
const byUri = new Map<string, Rec>();
const counts: Record<string, number> = {};
const literal = (v: Param) =>
  v === null
    ? "NULL"
    : typeof v === "number"
      ? String(v)
      : `'${v.replaceAll("\u0000", "").replaceAll("'", "''")}'`;
let sql: string[] = [];
let size = 0;
const out = join(root, "local/load.sql");
/** Sends what has gathered. Everything can run twice, so a load that stops halfway is simply started again. */
async function send() {
  if (!sql.length) return;
  await Bun.write(out, sql.join("\n") + "\n");
  // A remote import can fail while wrangler waits for it, so it is tried again.
  for (let attempt = 1; ; attempt++) {
    try {
      wrangler("--file", out);
      break;
    } catch (e) {
      if (attempt === 3) throw e;
      await Bun.sleep(20_000);
    }
  }
  sql = [];
  size = 0;
}
const now = Date.now();

const batch = where[0] === "--remote" ? 8_000_000 : 30_000_000;

for (const { record: original, at } of records) {
  let record = original;
  if (typeof record.document === "string" && record.document.includes("|")) {
    const [archive, ...reference] = record.document.split("|");
    record = { ...record, document: documentId(archive!, reference.join("|")) };
  }
  const hash = hashOf(record);
  const docId = record.$type?.endsWith(".reading")
    ? record.document
    : record.$type?.endsWith(".emptySearch")
      ? record.where
      : undefined;
  const document = documents.get(docId);
  let check: ReturnType<typeof validateRecord>;
  try {
    if (record.$type.endsWith(".reading")) {
      const reading = hideLiving(
        record as unknown as ReadingRecord,
        document?.yearTo,
      );
      for (const entry of reading.entries) {
        const ekey = mentionAddress(
          reading.document,
          reading.page,
          entry.id,
          "x",
        ).slice(0, -2);
        if (suppressed.has(fingerprint(ekey))) delete entry.text;
        entry.people = entry.people?.map((p) => {
          if (
            p.withheld ||
            !suppressed.has(
              fingerprint(
                mentionAddress(
                  reading.document,
                  reading.page,
                  entry.id,
                  p.role,
                  p.n,
                ),
              ),
            )
          )
            return p;
          delete entry.note;
          delete entry.text;
          return {
            role: p.role,
            ...(p.n !== undefined && { n: p.n }),
            withheld: true,
          };
        });
      }
      record = reading as unknown as Rec;
    }
    check = validateRecord(record, { document });
  } catch {
    check = validateRecord(record, { document });
    if (check.ok) check = { ok: false, errors: ["could not be read"] };
  }
  if (!check.ok) {
    rejected.push(`${at}: ${check.errors.slice(0, 3).join(" ")}`);
    continue;
  }
  const type = typeOf(record);
  // Nothing written about a person reported as possibly alive comes back.
  if (
    (type === "link" || type === "comment") &&
    [record.a, record.b, record.subject].some(
      (x) => typeof x === "string" && suppressed.has(fingerprint(x)),
    )
  ) {
    if (type === "comment") {
      rejected.push(`${at}: about someone reported as possibly alive`);
      continue;
    }
    record = { ...record, because: "[removed]" };
  }
  if (record.decision === "may-be-alive") {
    rejected.push(
      `${at}: may-be-alive is done with the review action, not by loading`,
    );
    continue;
  }
  counts[type] = (counts[type] ?? 0) + 1;
  let rkey = hash.slice(0, 24);
  if (type === "document") {
    const doc = documentId(record.archive, record.reference);
    rkey = documents.has(doc) ? `${doc}.${hash.slice(0, 12)}` : doc;
    if (!documents.has(doc))
      documents.set(doc, record as unknown as DocumentRecord);
  }
  const uri = uriFor(type, rkey);
  byUri.set(uri, record);
  if (type === "reading") {
    for (const e of record.entries) {
      for (const p of e.people ?? []) {
        if (p.name)
          mentions.push({
            address: mentionAddress(
              record.document,
              record.page,
              e.id,
              p.role,
              p.n,
            ),
            norm: clean(p.name.asWritten),
            uri,
          });
      }
    }
  }
  let claims;
  if (type === "verdict") {
    const subject = String(record.subject);
    const under = subject.startsWith("at://")
      ? mentions.filter((m) => m.uri === subject)
      : mentions.filter(
          (m) =>
            m.address === subject ||
            (!parseAddress(subject)?.role &&
              m.address.startsWith(subject + "/")),
        );
    claims = claimsOf(record, under, byUri.get(subject));
  }
  for (const [statement, params] of statementsFor(record, {
    uri,
    hash,
    addedAt: now,
    document,
    claims,
  })) {
    // Numbered parameters may repeat; plain "?" does not occur.
    const line =
      statement
        .replace(/\s*\n\s*/g, " ")
        .replace(/\?(\d+)/g, (_, n) => literal(params[Number(n) - 1]!)) + ";";
    sql.push(line);
    size += line.length;
  }
  if (size > batch || sql.length > 10_000) await send();
}

sql.push(
  `INSERT OR REPLACE INTO snapshots (name, part, at, json) VALUES ('changed', 0, ${now}, '');`,
);
await send();

console.log(
  `Files: ${files.length}. Accepted: ${
    Object.entries(counts)
      .map(([t, n]) => `${n} ${t}`)
      .join(", ") || "nothing"
  }. Rejected: ${rejected.length}.`,
);
for (const line of rejected.slice(0, 50)) console.log("  " + line);
if (rejected.length > 50) console.log(`  and ${rejected.length - 50} more`);
