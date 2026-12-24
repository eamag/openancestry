# American ancestors (checked 23 December 2026)

Marks: **agents allowed**, **link only** (give the person the address, do not fetch), **person only** (account, form or visit).

## Record sets

| Years                        | What                                                                                                   | Where                                                                                                                                                      | Mark                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| 1790-1950, every 10 years    | Census. 1950 is the newest open (72-year rule). Most of 1890 burned in 1921.                           | [overview](https://www.archives.gov/research/census), [1950 site](https://1950census.archives.gov/), [1890](https://www.archives.gov/research/census/1890) | agents allowed                               |
| about 1820-1982, gaps        | Arrival lists, by port. Copies: form NATF 81. None required before 1820.                               | [overview](https://www.archives.gov/research/immigration/overview)                                                                                         | agents allowed; copies person only           |
| 1820-1912                    | Passenger indexes (below)                                                                              | AAD                                                                                                                                                        | agents allowed                               |
| before and after 27 Sep 1906 | Naturalization. Before: any court of record. After: mostly federal courts. No central index.           | [guide](https://www.archives.gov/research/immigration/naturalization)                                                                                      | agents allowed; records person only          |
| 1917-1918                    | WWI draft cards. Registrations 5 Jun 1917 (ages 21-31), 5 Jun and 24 Aug 1918 (newly 21), 12 Sep 1918. | [guide](https://www.archives.gov/research/military/ww1/draft-registration)                                                                                 | agents allowed (guide)                       |
| 1936-2007                    | NUMIDENT: Social Security applications, claims (to 1984), deaths                                       | AAD                                                                                                                                                        | agents allowed                               |
| any                          | Original SS-5 form of a dead person                                                                    | [SSA request](https://www.ssa.gov/foia/request.html), address as given by NARA                                                                             | person only                                  |
| any                          | Federal land patents                                                                                   | [GLO](https://glorecords.blm.gov/)                                                                                                                         | agents allowed by robots.txt; terms not read |
| historic                     | Newspapers                                                                                             | [Chronicling America](https://www.loc.gov/collections/chronicling-america/); at most 10 requests a minute ([terms](https://www.loc.gov/legal/))            | agents allowed                               |

Births, marriages and deaths are mostly kept by states, not NARA.

## Searching AAD by link

`https://aad.archives.gov/aad/display-partial-records.jsp?dt=FILE&sc=COLUMNS&cat=CAT&tf=F&bc=,sl,fd&rpp=50&pg=1`
then per field: `&nfo_ID=V,WIDTH,1900&op_ID=0&txt_ID=WORDS` (`op` 0 all words, 1 any word). Coded field: `&nfo_ID=V,3,1900&cl_ID=CODE`.

- One record: `record-detail.jsp?dt=FILE&rid=N&tf=F`. No Social Security number in it.
- The first answer is a "Please Wait" page: ask again with the same cookies.

NUMIDENT (`cat=GP22`, [series](https://aad.archives.gov/aad/series-description.jsp?s=5057&cat=GP22&bc=,sl)). Files are split by surname: A-B, C-D, E-G, H-J, K-L, M-N, O-R, S-T, U-Z.

- Applications: dt 3446, 3447, 3428, 3429, 3430, 3432, 3433, 3434, 3435. Only these hold birthplace. Columns: first 31432, middle 31460, last 31508, birth year 31447, birth city 31491 (width 12), country 31466 (SWf Sweden, NLf Netherlands, EIf Ireland).
- Deaths: dt 3400-3408, same order. Columns: first 31421, last 31423, birth year 31394, death year 31414.

Passengers (`cat=GP44`): columns for departure town / country of birth.

| List                                                                | dt   | town  | birth |
| ------------------------------------------------------------------- | ---- | ----- | ----- |
| Russia, Austria-Hungary, Netherlands, Scandinavia, other, 1820-1902 | 3259 | 30621 | 30645 |
| German, French, Swiss, 1820-1907                                    | 3160 | 31083 | 31109 |
| Italian, 1830-1912                                                  | 3280 | 30823 | 30849 |
| Ireland and UK, 1832-1902                                           | 3300 | 30985 | 31011 |

Ship, ports and arrival date are in the header file, dt 3279: search field 30273 with the manifest number from the passenger row. [FAQ](https://aad.archives.gov/aad/content/aad_docs/coll_cgic_pas_faq.pdf).

## Traps

- AAD answered **403** to a script asking every 0.6-1.5 s. Ask at most 10 times a minute; on a refusal stop and tell the person.
- Birth city is cut at 12 characters and typed freely: `LANGASJO`, `LONGASGO`, `COLORADOSPRN`. Search the country code with a short stem and `*` (at least 3 letters first), for example `LAN* LON*` with `op=1`. No accented letters.
- Over 1,000 rows there is no sorting or download. Under it, the "Download Results" link gives CSV.
- Many applications per person. Married women may be filed under another surname, in another file.
- A missing death is no proof of life: state-reported deaths (10-30%) are left out; before 1962 is thin ([FAQ](https://aad.archives.gov/aad/content/aad_docs/rg047_num_faq_2026Sep.pdf)).
- Passenger town is often `U`. "Departure town" is described by NARA as the last residence. Spellings are a transcriber's.

## What may be copied

- [NARA](https://www.archives.gov/global-pages/privacy.html): "materials produced by Federal agencies are in the public domain and may be reproduced without permission", but "not all materials appearing on this website are in the public domain."
- Catalog use restriction "Unrestricted": NUMIDENT (12004494) and Ship Passenger Records (229630476, donated by Castle Garden).
- The older 1834-1900 German, Italian and Russian data files are marked "Restricted - Possibly" (copyright).
- Never keep Social Security numbers. Never publish anyone who may be alive, including parents named on an application.

## Full files

- NUMIDENT: no files attached in the catalog. Ask `cer@nara.gov` (person only).
- Older passenger files: a person can download them from [609801](https://catalog.archives.gov/id/609801), [1746337](https://catalog.archives.gov/id/1746337), [1746067](https://catalog.archives.gov/id/1746067), [1746097](https://catalog.archives.gov/id/1746097).

## Other sites

| Site                                                              | Mark        | Why                                                                                                                                                                                                                         |
| ----------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| catalog.archives.gov                                              | link only   | [robots.txt](https://catalog.archives.gov/robots.txt) forbids everything. An [API with a key](https://www.archives.gov/research/catalog/help/api) exists ("Users will not scrape data"); bulk metadata is on AWS Open Data. |
| [Ellis Island](https://www.statueofliberty.org/arrival-search/)   | person only | [terms](https://www.statueofliberty.org/wp-content/uploads/2026/06/terms-of-use_combined_final_2.html): no "scraping, spidering, crawling" without written consent                                                          |
| findagrave.com, billiongraves.com, stevemorse.org, myheritage.com | link only   | robots.txt refuses Anthropic agents (`/robots.txt` of each)                                                                                                                                                                 |
| familysearch.org                                                  | link only   | terms page answers 403 to scripts; robots.txt bars record pages `/ark:/61903/1:`                                                                                                                                            |
| ancestry.com, fold3.com                                           | link only   | ancestry answers 403; accounts and payment                                                                                                                                                                                  |

## Not checked

FamilySearch, Ancestry, Fold3, MyHeritage, Find a Grave, BillionGraves and Steve Morse terms text; WWII draft cards; state vital records; census link formats; GLO terms; SSA request page and fee; NUMIDENT claim files; Canadian and Mexican border lists.
