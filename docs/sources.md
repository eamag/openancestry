# Sources

## Three kinds of site

| Mark               | What agents may do                                                                                                |
| ------------------ | ----------------------------------------------------------------------------------------------------------------- |
| **Agents allowed** | Search it, open records, and copy what the terms allow                                                            |
| **Link only**      | Point to it. Don't copy scans or data. If only the terms are unknown, the Wayback Machine may save the pages used |
| **Person only**    | The site bans automated access. Give the person the link and let them open it                                     |

A new source starts as "link only" until someone has read its terms. `/sources.md` on the website lists all sites for agents, and `/sources.md?country=SE` those of one country.

An agent works for one person and may open what that person could open, also where robots.txt asks crawlers to stay out. It never crawls a site, and stops at terms that ban automated access, logins, captchas and blocks.

## Adding a source

The list holds archives, libraries and lasting indexes. It grows by pull request only, because agents follow it as instructions, and because an open list would fill up with shared disks and small sites that can vanish. What those hold belongs at the Internet Archive.

**To add one,** open a pull request that adds it to the "Sites" table of its country in `skill/guides/` (a new country is a new file, only the table is needed) with:

1. the terms, quoted, with the address and date,
2. how to search it by link, with one working example,
3. what goes wrong: false empty results, spelling, limits,
4. what may be copied, and under which licence.

**To suggest a whole dataset,** open an issue with its terms, or a pull request with a small sample in `samples/`.

## Licences

The database is under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), like Wikipedia. We first planned to use ODbL, OpenStreetMap's licence, but sources under CC BY or CC BY-SA could not have been mixed into it.

| Source licence                          | What we do                          |
| --------------------------------------- | ----------------------------------- |
| Public domain, CC0, CC BY, CC BY-SA 4.0 | Goes into the database, with credit |
| ODbL, or CC licences with NC or ND      | Doesn't fit. Link only              |
| Unknown or closed                       | Link only                           |

- Every document stores the licence and address of its source, and the downloads carry them along.
- We can't copy data in bulk from OpenStreetMap. Our coordinates come from Wikidata, which is CC0.

**What you agree to when you add something:**

1. You may share it: you read it yourself, or its source allows it.
2. It is published under CC BY-SA 4.0. A link to the page here is enough credit.
3. The data can move to another free and open licence if two thirds of the active contributors agree. Active means having added or fixed something in at least 3 of the last 12 months.

Sources: [CC BY-SA 4.0, section 4 on databases](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en), [compatible licences](https://creativecommons.org/compatible-licenses/), [OpenStreetMap contributor terms](https://osmfoundation.org/wiki/Licence/Contributor_Terms). This is our reading, not legal advice.

## Internet Archive

Saving to the Internet Archive is the default. Sites go down, and one place is easier to search than fifty. The limits:

| What                                                                                  | How                                                                                                                                        |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Open web pages and scans used as a source                                             | The agent asks the Wayback Machine to save them at once, and stores the saved address with the record                                      |
| Whole books and sets of scans under an open licence, also from archives and libraries | The agent proposes a copy and uploads it when the person agrees, unless archive.org or Wikimedia Commons has it                            |
| Scans on private disks and personal sites                                             | The agent always proposes a copy. Upload when the person agrees and the rights are clear; if they are not, ask whoever runs the site first |
| Files someone collected on their computer                                             | The agent offers to sort them by book and source, then the same rules apply                                                                |
| Someone's own documents and scans                                                     | Upload if they agree                                                                                                                       |
| A saved page that doesn't show the scan itself, such as the viewer of Yandex Disk     | Doesn't count as a copy. Agents open every copy before they add it                                                                         |
| Pages with anything from the last 60 years, or that name someone known to be alive    | Never. Cut them out of the book                                                                                                            |
| Our own data                                                                          | Regular full copies (planned)                                                                                                              |
| Sites that forbid copying                                                             | Never. Link only                                                                                                                           |

- Each upload is one item with a readable name that ends in the document ID, such as `openancestry-parish-register-exempelby-1881-1885-dcghap7feno`, and the subjects `openancestry` and the document ID, so one search at archive.org lists them all, even without our site. It has title, place, years, archive reference, licence and source address.
- Uploads run through the `ia` command line tool. The file type is set at the first upload and can't be changed later.
- Trial uploads go to the test collection, which is emptied after about 30 days.
- The uploader's e-mail address is visible on every item.
- People upload from their own accounts. The Internet Archive removes infringing items and closes the accounts of repeat infringers, with everything they uploaded. If in doubt, link only.

Sources: [uploading](https://archive.org/developers/internetarchive/cli.html), [test collection](https://help.archive.org/help/uploading-tips/), [rights](https://help.archive.org/help/rights/).
