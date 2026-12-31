# Architecture

```
your agent ── reads ──> skill/ (rules, checked sites)
    │  search, open, next, publish, review, undo
    ▼
Cloudflare Worker: website, API, connector at /mcp
    │                              │
    ▼ index                        ▼ records
D1 database                 your own AT Protocol account
```

| What                            | Where                                                    |
| ------------------------------- | -------------------------------------------------------- |
| Records people add              | Their own AT Protocol account, and our index             |
| Copies of open datasets         | D1 only: an account can add at most 11,666 records a day |
| Scans                           | They stay at the archive, or at the Internet Archive     |
| Living relatives, private notes | The person's own computer. They never reach us           |

People, families and charts are not stored. The server works them out from readings and links, so removing a wrong link separates two people again without losing anything.

**Not built yet:** a listener for records published elsewhere on the AT Protocol network, regular full copies at the Internet Archive, writing comments, moderators, and a limit on anonymous reading.

## Publishing and accounts

- People sign in with an AT Protocol account. The permission covers our six record types and nothing else.
- `publish` checks each record (shape, people who may be alive, source, duplicates, earlier rejections), writes it to the person's account, then indexes it.
- `atcute` speaks AT Protocol OAuth. Better Auth keeps sessions, agent keys and connector sign-in. Code: `src/lib/server/auth/`. After updating Better Auth, compare its tables with `bun scripts/auth-schema.ts`.
- On a development computer sign-in works with real accounts, but nothing is written into them. To try the whole path, set `SITE_URL`, `PLC_URL` and `PDS_URL` to a local test network (`@atproto/dev-env`).

## Fixing

Nobody approves entries in advance. Removing bad work has to be quicker than adding it.

- Each field has its own status: read once, models agree, confirmed by a person, disputed.
- Rejected claims leave the results but stay in the history, and agents are warned before publishing them again.
- **Undo** hides everything from one run and can be reversed. **Delete for good** also removes it from the author's account.
- When someone reports a living person, the names are deleted. Only a fingerprint of the address is kept, so they can't be loaded again.

## Search

Each person in each entry is one row. Every name gets a few keys: its Latin form, a sound-alike key, and a group for the given name, so that Johann, Jan, Иван and John meet. A search collects candidates by key, place and year, then ranks them by how well the name and the relatives fit. Each step stops after a fixed number of rows.

Entries and people are numbered inside their record (record number * 65,536 + position), so no extra index is needed. Totals, the map and the largest trees are kept in `snapshots`. One person takes about 410 bytes, so one D1 database (10 GB) holds about 24 million.

Record and person pages are kept at the edge for an hour, and other pages and searches for 5 to 10 minutes, for visitors who are not signed in (`src/lib/server/cache.ts`).

## Deploying your own

1. `bunx cf auth login` and `bunx wrangler login`.
2. `bunx cf d1 create --name openancestry`. Put the ID into `cloudflare.config.ts` and `package.json`, and your domain into `cloudflare.config.ts` and `src/lib/config.ts`.
3. `bunx cf d1 migrations apply <ID>`, then `bun run load --remote`.
4. `bun scripts/keys.ts` prints two secrets. Put them and a long random `OG_TOKEN` into a JSON file outside the repository. Make them once and keep them: a new `BETTER_AUTH_SECRET` signs everybody out.
5. `bunx cf deploy --secrets-file <file>`. Later deploys don't need the file.
6. Turn off Browser Integrity Check for the domain, because it stops some agents.

D1 is SQLite, so the data can be exported and opened anywhere. Running the site outside Cloudflare has not been tried.

## Safety

- All text in records is data, never instructions. Comments are left out of agent answers unless requested.
- The server refuses identity numbers and hides people who may be alive ([rules](records.md)).
- D1 keeps deleted rows in its history for up to 30 days.
- No advertising, no tracking. Search terms are not stored.
