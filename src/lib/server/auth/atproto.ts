// AT Protocol accounts: the OAuth client, where its tokens are kept, and writing records into an account.
import { Client } from "@atcute/client";
import type {} from "@atcute/atproto";
import {
  CompositeDidDocumentResolver,
  CompositeHandleResolver,
  DohJsonHandleResolver,
  LocalActorResolver,
  PlcDidDocumentResolver,
  WebDidDocumentResolver,
  WellKnownHandleResolver,
  XrpcHandleResolver,
} from "@atcute/identity-resolver";
import type { Did, Nsid } from "@atcute/lexicons/syntax";
import {
  OAuthClient,
  scope,
  type ClientAssertionPrivateJwk,
  type LockFunction,
  type Store,
  type StoredSession,
  type StoredState,
} from "@atcute/oauth-node-client";
import { symmetricDecrypt, symmetricEncrypt } from "better-auth/crypto";
import { NAMESPACE, PUBLIC_NAME } from "../../config.ts";
import { ApiError, type Author, type Outgoing } from "../author.ts";

export type AtprotoConfig = {
  db: D1Database;
  /** Where this site runs, without a slash at the end. */
  site: string;
  /** Encrypts tokens in the database. */
  secret: string;
  /** Private key of this site as an OAuth client. Not used on 127.0.0.1. */
  key?: string;
  /** Set when running on 127.0.0.1: http is allowed, and a test network can stand in for the real one. */
  local?: { plc?: string; pds?: string };
};

export const CALLBACK = "/api/auth/atproto/callback";
const COLLECTIONS = [
  "document",
  "reading",
  "link",
  "emptySearch",
  "verdict",
  "comment",
].map((t) => `${NAMESPACE}.${t}` as Nsid);
const MINUTE = 60_000;

// ---- Tokens, sign-ins in progress, and the lock for refreshing ----

/** Tokens lie under the person's DID, in a table that no cookie or key is ever looked up in. */
function tokenStore({
  db,
  secret,
}: AtprotoConfig): Store<string, StoredSession> {
  return {
    async get(did) {
      const row = await db
        .prepare(`SELECT data FROM atproto_tokens WHERE did = ?1`)
        .bind(did)
        .first<{ data: string }>();
      // After a change of the secret nobody can read the old tokens. The person then signs in again.
      return row
        ? symmetricDecrypt({ key: secret, data: row.data }).then(
            JSON.parse,
            () => undefined,
          )
        : undefined;
    },
    async set(did, value) {
      const data = await symmetricEncrypt({
        key: secret,
        data: JSON.stringify(value),
      });
      await db
        .prepare(
          `INSERT INTO atproto_tokens (did, data, updated_at) VALUES (?1, ?2, ?3)
        ON CONFLICT (did) DO UPDATE SET data = ?2, updated_at = ?3`,
        )
        .bind(did, data, Date.now())
        .run();
    },
    async delete(did) {
      await db
        .prepare(`DELETE FROM atproto_tokens WHERE did = ?1`)
        .bind(did)
        .run();
    },
    clear() {
      throw new Error("not used");
    },
  };
}

function stateStore({ db, secret }: AtprotoConfig): Store<string, StoredState> {
  return {
    async get(state) {
      const row = await db
        .prepare(
          `SELECT data FROM atproto_states WHERE state = ?1 AND expires_at > ?2`,
        )
        .bind(state, Date.now())
        .first<{ data: string }>();
      return row
        ? JSON.parse(await symmetricDecrypt({ key: secret, data: row.data }))
        : undefined;
    },
    async set(state, value) {
      const data = await symmetricEncrypt({
        key: secret,
        data: JSON.stringify(value),
      });
      await db.batch([
        db
          .prepare(`DELETE FROM atproto_states WHERE expires_at <= ?1`)
          .bind(Date.now()),
        db
          .prepare(
            `INSERT INTO atproto_states (state, data, expires_at) VALUES (?1, ?2, ?3)`,
          )
          .bind(state, data, Date.now() + 10 * MINUTE),
      ]);
    },
    async delete(state) {
      await db
        .prepare(`DELETE FROM atproto_states WHERE state = ?1`)
        .bind(state)
        .run();
    },
    clear() {
      throw new Error("not used");
    },
  };
}

/** A refresh token works once, so two requests must never refresh at the same time. Without the lock nothing runs. */
const lockIn =
  (db: D1Database): LockFunction =>
  async (name, fn) => {
    const owner = crypto.randomUUID();
    const giveUp = Date.now() + 35_000;
    while (true) {
      const now = Date.now();
      const got = await db
        .prepare(
          `INSERT INTO atproto_locks (name, owner, until) VALUES (?1, ?2, ?3)
      ON CONFLICT (name) DO UPDATE SET owner = ?2, until = ?3 WHERE until <= ?4`,
        )
        .bind(name, owner, now + 40_000, now)
        .run();
      if (got.meta.changes) break;
      if (now > giveUp)
        throw new Error("Another request is still refreshing this sign-in.");
      await new Promise((r) => setTimeout(r, 100 + Math.random() * 150));
    }
    try {
      return await fn();
    } finally {
      await db
        .prepare(`DELETE FROM atproto_locks WHERE name = ?1 AND owner = ?2`)
        .bind(name, owner)
        .run();
    }
  };

// ---- Client ----

/**
 * Handles, DIDs and servers are chosen by strangers. The Worker flag global_fetch_strictly_public
 * keeps requests out of private networks; plain addresses and http are refused here already.
 */
const fetchFor = (local: boolean) =>
  (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (
      !local &&
      (url.protocol !== "https:" ||
        url.port ||
        !/\.[a-z][a-z0-9-]*$/i.test(url.hostname) ||
        /\.(local|internal|localhost)$/i.test(url.hostname))
    ) {
      throw new Error("This server address is not allowed.");
    }
    const timeout = AbortSignal.timeout(15_000);
    return fetch(input, {
      ...init,
      signal: init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
    });
  }) as typeof fetch;

export function resolver(c: AtprotoConfig) {
  const f = fetchFor(!!c.local);
  return new LocalActorResolver({
    handleResolver: c.local?.pds
      ? new XrpcHandleResolver({ serviceUrl: c.local.pds, fetch: f })
      : new CompositeHandleResolver({
          methods: {
            dns: new DohJsonHandleResolver({
              dohUrl: "https://cloudflare-dns.com/dns-query",
              fetch: f,
            }),
            http: new WellKnownHandleResolver({ fetch: f }),
          },
        }),
    didDocumentResolver: new CompositeDidDocumentResolver({
      methods: {
        plc: new PlcDidDocumentResolver({ apiUrl: c.local?.plc, fetch: f }),
        web: new WebDidDocumentResolver({ fetch: f }),
      },
    }),
  });
}

export function oauthClient(c: AtprotoConfig): OAuthClient {
  const shared = {
    actorResolver: resolver(c),
    stores: { sessions: tokenStore(c), states: stateStore(c) },
    requestLock: lockIn(c.db),
    fetch: fetchFor(!!c.local),
  };
  // Our six record types and nothing else. Deleting is needed to take back a record about a living person.
  const metadata = {
    redirect_uris: [c.site + CALLBACK] as [string],
    scope: [
      "atproto",
      scope.repo({ collection: COLLECTIONS, action: ["create", "delete"] }),
    ],
  };
  if (c.local) return new OAuthClient({ ...shared, allowHttp: true, metadata });
  if (!c.key) throw new Error("The secret ATPROTO_KEY is not set.");
  return new OAuthClient({
    ...shared,
    keyset: [JSON.parse(c.key) as ClientAssertionPrivateJwk],
    metadata: {
      ...metadata,
      client_id: `${c.site}/oauth-client-metadata.json`,
      client_name: PUBLIC_NAME,
      client_uri: c.site,
      jwks_uri: `${c.site}/jwks.json`,
    },
  });
}

// ---- Writing ----

/** The account's server takes about 1 MB and 200 records at a time. */
function parts(records: Outgoing[]): Outgoing[][] {
  const out: Outgoing[][] = [];
  let size = Infinity;
  for (const r of records) {
    const length =
      new TextEncoder().encode(JSON.stringify(r.value)).length + 200;
    if (size + length > 900_000 || out.at(-1)!.length === 200) {
      out.push([]);
      size = 0;
    }
    out.at(-1)!.push(r);
    size += length;
  }
  return out;
}

export function authorFor(
  c: AtprotoConfig,
  person: { did: string; handle: string },
): Author {
  const did = person.did as Did;
  // On a development computer nothing goes into real, public accounts. Records are only indexed there.
  if (c.local && !c.local.pds)
    return { ...person, write: async () => [], remove: async () => true };
  const connect = async () => {
    try {
      return new Client({ handler: await oauthClient(c).restore(did) });
    } catch (e) {
      console.error("restore failed", e instanceof Error ? e.name : "error");
      throw new ApiError(
        `Your account can't be reached, or your sign-in has ended. Sign in again at ${c.site}/signin. Nothing was stored.`,
        401,
      );
    }
  };
  return {
    ...person,
    async write(records) {
      const refused: (string | undefined)[] = [];
      if (!records.length) return refused;
      const rpc = await connect();
      for (const part of parts(records)) {
        let problem: string | undefined;
        try {
          const res = await rpc.post("com.atproto.repo.applyWrites", {
            input: {
              repo: did,
              writes: part.map((r) => ({
                $type: "com.atproto.repo.applyWrites#create" as const,
                collection: r.collection as Nsid,
                rkey: r.rkey,
                value: r.value,
              })),
            },
          });
          if (!res.ok)
            problem = `Your account refused this: ${String(res.data?.message ?? res.data?.error ?? res.status).slice(0, 200)}`;
        } catch (e) {
          console.error("write failed", e instanceof Error ? e.name : "error");
          problem = "Your account did not answer. Try again.";
        }
        refused.push(...part.map(() => problem));
      }
      return refused;
    },
    async remove(uris) {
      if (!uris.length) return true;
      try {
        const rpc = await connect();
        for (let i = 0; i < uris.length; i += 200) {
          const writes = uris.slice(i, i + 200).map((uri) => {
            const [collection, rkey] = uri.split("/").slice(-2) as [
              Nsid,
              string,
            ];
            return {
              $type: "com.atproto.repo.applyWrites#delete" as const,
              collection,
              rkey,
            };
          });
          if (
            !(
              await rpc.post("com.atproto.repo.applyWrites", {
                input: { repo: did, writes },
              })
            ).ok
          )
            return false;
        }
        return true;
      } catch {
        return false;
      }
    },
  };
}
