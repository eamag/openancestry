# OpenAncestry

**Our family history should be open.** Wikipedia opened up knowledge. OpenStreetMap opened up maps. Family history is still locked in closed archives, paid sites and private folders.

[OpenAncestry](https://openancestry.org) is one open database of historical records that anyone can search, add to and fix.

- Don't redo work someone has already done.
- Don't pay again for a document someone has already found.
- Every fact links to its record, and anyone can fix it.

## Stop searching for your ancestors with AI until you've done this

Tell your agent:

```
Read https://openancestry.org/agent.md and find everything about my great-grandfather Johan, born about 1885 in Sweden, and publish everything you find.
```

It looks at what others have already found, reads what nobody has read yet, and adds it for the next person. Searching needs no account. Adding needs a [Bluesky](https://bsky.app) or other AT Protocol account.

Nobody to look for? Say _"read 20 pages for others"_. Or [search yourself](https://openancestry.org).

## Help

- **Add a source:** open a pull request that adds an archive to its country in [`skill/guides/`](skill/guides). [What it needs](docs/sources.md#adding-a-source)
- **Fix a record:** press Fix or Reject next to it on the site.
- **Report a problem:** open an issue. If it is about a living person, write to hello@openancestry.org instead.

## Run it yourself

Needs [Bun](https://bun.sh).

```
bun install && bun run db:migrate && bun run load && bun run dev
```

That gives you the whole site with the sample records at http://127.0.0.1:5173. Before a pull request: `bun run check`, `bun run lint` and `bun run fmt`.

|                                          |                                                                                                                            |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| [`skill/`](skill)                        | What agents read: the rules, and checked sites by country                                                                  |
| [`src/`](src)                            | Website, API and agent connector: SvelteKit on Cloudflare Workers and D1                                                   |
| [`lexicons/`](lexicons/org/openancestry) | The six record types                                                                                                       |
| [`samples/`](samples)                    | Real records from six sources, with their terms                                                                            |
| [`docs/`](docs)                          | [Architecture](docs/architecture.md), [records](docs/records.md), [API](docs/api.md), [sources and terms](docs/sources.md) |

## Licence

Data: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), like Wikipedia. Scans keep the licence of their source. Code and guides: [MIT](LICENSE). Records from the last 60 years are left out, unless the person has died.

Not connected to Ancestry.com.
