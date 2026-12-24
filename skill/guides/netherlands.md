# Netherlands

Checked 2026-12-23. "agents allowed" = the site's own files or terms permit it; "link only" = give the person the address; "person only" = blocked or not permitted for agents.

## Start

1. Ask for a name, a place (town, not just "Holland") and a rough year. Ask about spouse and parents: they separate namesakes.
2. Search Open Archives for the civil registration (burgerlijke stand) entry, then follow the parents it names, one generation at a time.
3. Cite the record page `https://www.openarchieven.nl/{archive}:{uuid}`.

## Which records, which years

- Civil registration starts in 1811: births (Geboorte), marriages (Huwelijk, names both couples of parents), deaths (Overlijden, usually names parents and partner).
- Winterswijk in Open Archives, Gelders Archief (code `gld`), as found for one surname (Oonk): births 1812-1922, marriages 1812-1947, deaths 1812-1972.
- Before 1811: church books (DTB). That search found no Winterswijk DTB entries for Oonk, only police and population registers 1754-1797 from Erfgoedcentrum Achterhoek en Liemers (`eal`). DTB may be elsewhere or under another spelling.
- Public access: birth registers after 100 years, marriage after 75, death after 50, counted from when the register was closed (Civil Code 1:17a, read at https://wetboekplus.nl/burgerlijk-wetboek-boek-1-artikel-17a-gemeentelijke-archiefbewaarplaats/ ). Younger people: the person asks the municipality.

## Search by link (the person can open these)

- `https://www.openarchieven.nl/search.php?name=Jan+Oonk+%26+Janna+1850-1880&lang=en` (two names, year or period).
- Tricks: `"Jan Oonk"` exact, `K*sper` and `?` wildcards, `~Orbon` sounds-like, `-Aaltje` excludes, `$` only with scan. Source: https://www.openarchieven.nl/help/item.php/371?lang=en

## Search as an agent

- Connector (MCP, no key): `https://mcp.openarchieven.nl/` with `search_records`, `show_record`, `match_record`, `get_births`, `get_marriages`, `get_deaths`. (Listed in llms.txt; not tried here.)
- API: `https://api.openarchieven.nl/1.1/records/search.json?name=Oonk+1830-1915&eventplace=Winterswijk&archive_code=gld&number_show=100&start=0&sort=4`
- Full record with all people and roles: `.../1.1/records/show.json?archive=gld&identifier={uuid}`. The search line shows only the people who match the name.
- Limit 4 requests per second (use 2 or fewer). `start` stops at 10000. API description: https://api.openarchieven.nl/openapi.yaml

## Traps

- Surnames were only fixed with civil registration in 1811. In the east (Achterhoek, Twente, Drenthe) people were named after the farm they lived on, so a man who moved could change name; before 1811 search by given names, spouse, parents and farm. Source: https://www.dutchgenealogy.nl/farm-names/ (link only).
- A wife is recorded under her maiden name. Children are often found by searching the mother.
- Spelling varies: Hoitink/Hoijtink, te/Te, Hendrik/Hindrik, Berendina/Barendina. Use wildcards and `~`.
- Given names repeat in a family: a child may carry the name of a dead brother or sister. Compare both parents, spouse and ages; if two candidates fit, say so.
- Index entries are transcriptions and ages are often a year off. Open the scan when it matters.
- Emigrants from Winterswijk may appear with another spelling abroad.

## What may be copied

- Gelders Archief index data: CC0 1.0. Open Archives: "This dataset is offered by Open Archives under a Creative Commons 0 license (Public Domain Dedication)" and "The dataset can contain URLs to images and images of third-party viewers, the CC0-license does not apply to those items!" https://www.openarchieven.nl/datasets/gld?lang=en
- Other archives differ (some CC BY-SA 4.0). Check the dataset page of each, for example `https://opendata.archieven.nl/dataset/{guid}` (field "Licentie"; the guid is in the record's Provenance remark).
- Scans: check the licence on the item. Never publish people who may be alive.

## Sites

| Site                                  | Access                                                   | Terms                                                                                         |
| ------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| openarchieven.nl, API, MCP            | agents allowed (search and cite, no AI training)         | https://www.openarchieven.nl/robots.txt , https://www.openarchieven.nl/disclaimer.php?lang=en |
| opendata.archieven.nl dataset pages   | agents allowed for CC0 datasets                          | https://opendata.archieven.nl/robots.txt , https://www.archieven.nl/nl/disclaimer             |
| geldersarchief.nl (scans, permalinks) | link only; site may not be copied, licence per item      | https://www.geldersarchief.nl/informatie/disclaimer                                           |
| dutchgenealogy.nl                     | link only (all rights reserved)                          | https://www.dutchgenealogy.nl/copyright/                                                      |
| wiewaswie.nl                          | person only (bot check)                                  | https://www.wiewaswie.nl/en/terms-and-conditions/                                             |
| familysearch.org                      | person only (refused our request, login for many images) | https://www.familysearch.org/en/legal/terms                                                   |
| delpher.nl (newspapers)               | person only (robots.txt blocks other agents)             | https://www.delpher.nl/over-delpher/gebruiksvoorwaarden                                       |
| cbgfamilienamen.nl (surnames)         | person only (refused our request)                        | https://www.cbgfamilienamen.nl/robots.txt                                                     |

## Only a person can do

Pass bot checks, log in, ask a municipality for recent or certified records, visit the archive, decide about contacting living relatives.

## Not checked

Terms texts of WieWasWie, FamilySearch and Delpher; scans and their licences; the MCP tools; ECAL's own site and terms; church books for Winterswijk; other towns and provinces; Belgian records; emigration lists and passenger lists; Nationaal Archief.
