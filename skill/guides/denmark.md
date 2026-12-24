# Finding Danish ancestors (about 1700-1950)

Checked 24 December 2026.

## Sites

No site here gave terms that clearly allow agents. "link only" mostly means the terms were not read.

| Site                                                                                          | Mark                    | Terms                                                                                                                                                                                                                                |
| --------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| arkivalieronline.rigsarkivet.dk, rigsarkivet.dk (National Archives: scans)                    | link only               | not read; pages and https://arkivalieronline.rigsarkivet.dk/robots.txt timed out                                                                                                                                                     |
| ddd.dda.dk (Danish Demographic Database: transcribed censuses, church books, emigrants)       | link only               | no terms page seen. https://ddd.dda.dk/robots.txt : "crawl-delay: 30", "Disallow: /nygaard/". https://www.ddd.dda.dk/kiplink_en.htm : "a large database with free and open access for everybody" (says nothing on copying or agents) |
| aalborgstadsarkiv.dk, udvandrerarkivet.dk (Danish Emigration Archive)                         | link only               | none seen on the pages opened; https://www.aalborgstadsarkiv.dk/robots.txt gives 404                                                                                                                                                 |
| danishfamilysearch.com (censuses, church books)                                               | person only (block)     | not read; every page opened redirected to /privacy, which redirects in a loop. https://www.danishfamilysearch.com/robots.txt : "Disallow: /user/", "Crawl-delay: 10"                                                                 |
| familysearch.org (indexes and images)                                                         | link only               | https://www.familysearch.org/en/legal/terms not readable without a browser. robots.txt: "Disallow: /ark:/61903/1:"                                                                                                                   |
| dis-danmark.dk and subdomains (genealogy society: gravestones, indexes)                       | link only               | https://www.dis-danmark.dk/robots.txt : "Content-Signal: search=yes,ai-train=no,use=reference"; "Disallow: /" for ClaudeBot, anthropic-ai and other AI crawlers. Subdomain robots.txt not read                                       |
| slaegt.dk (Danske Slægtsforskere)                                                             | link only               | no terms link seen on the front page; robots.txt gives 404                                                                                                                                                                           |
| kbharkiv.dk                                                                                   | person only (bot check) | not read; https://kbharkiv.dk/robots.txt answers 202 with "x-amzn-waf-action: challenge"                                                                                                                                             |
| Paid: Ancestry (person only, its terms page answered 403), MyHeritage, Findmypast (link only) |                         | terms not read                                                                                                                                                                                                                       |

## Which records

Dates below are from the FamilySearch wiki pages Denmark Church Records, Denmark Naming Customs and Denmark Online Genealogy Records (`https://www.familysearch.org/en/wiki/<page>`).

- Church books: ordered kept from 1645-1646; some start earlier. No standard form until 1814, so older entries vary a lot. From 1814 duplicates were kept apart, so a second copy may fill a loss.
- From 1814 confirmations name the parents and give the christening date and place. Moving-in and moving-out lists begin in 1814, in some towns only about 1850.
- Censuses indexed: 1787, 1801, 1834, 1835 (duchies of Schleswig and Holstein), 1840, 1845, 1850, 1855, 1860, 1870, 1880, 1890, 1901, 1906, 1911, 1916, 1921, 1925, 1930, 1940 (not all on every site).
- Civil marriages: FamilySearch collection 1851-1961.
- Probate: FamilySearch probate indexes 1674-1851; https://www.brejl.dk/skift.html ; DDD has a probate register (skifteregister).
- Land: estate records 1436-1964 and deeds and mortgages 1572-1928, images only, at FamilySearch.
- Military: levying rolls (lægdsruller) as images at Rigsarkivet; conscription rolls 1789-1792 at FamilySearch.
- Emigrants: the Emigration Archive's protocol search (years offered 1868-1920, 412,034 people).

## Find parish and person

1. Get the Danish parish or birthplace from family papers, records abroad or the emigration protocol.
2. Emigrants (opened): `https://www.aalborgstadsarkiv.dk/UA.asp?UA=UAProtokol`. The form asks first name, surname, occupation, birthplace, last residence, destination, years and contract number. It posts, so there is no search link, and our test posts with a common name came back unfiltered: a person should use the form.
3. Censuses and church books at DDD: start at `https://ddd.dda.dk/` or, in English, `https://www.ddd.dda.dk/kiplink_en.htm` (both opened). Censuses are divided by the counties before 1970. The search pages (.asp) timed out, so no search link is given.
4. FamilySearch (not tested): collection "Denmark Church Records, 1484-1941", index and images.
5. Scans: a person browses Arkivalieronline by parish (not tested).
6. Place names: http://www.krabsen.dk/stednavnebase/ (listed by the wiki, not opened).
7. Jewish burials 1693-1886: http://www.tom.brondsted.dk/mosaiskebegravelser/ (listed, not opened).

## Traps

- Patronymics in -sen and -datter were the usual surname for most people. A daughter's ending may be shortened to d., dr. or dtr.
- Laws of 1828 and 1857 tried to fix surnames and were often ignored; children could get double patronymics. From 1892 the name in the parish register counted as the permanent one. A 1904 law made changing names easy.
- A farm name shows where someone lived. It is not a surname.
- Spelling reforms (1872, 1889, 1948): for example huus and hus, and varying ø and ö. Try variants.
- Married women usually kept their own surname until this changed gradually from the later 1800s.
- The emigration protocol also lists many non-Danes, for example Swedes.

## What may be copied

- No reuse licence was read for any site above. Link to the record and write down only the facts your person needs. Do not bulk copy transcripts or images.
- DDD says it stopped adding details that could identify people living or dead less than 10 years, and limits new transcription to censuses up to 1916, baptisms to 1906, marriages to 1921, confirmations to 1919: https://ddd.dda.dk/gdpr.html (this is not a copying licence).
- Never publish anyone who may be alive (https://openancestry.org/records.md).

## Only a person can do

- Open danishfamilysearch.com, kbharkiv.dk and Ancestry in a browser.
- Read the terms of Rigsarkivet and FamilySearch.
- Run the emigration and DDD searches and browse the scans.
- Write to the Emigration Archive (Udvandrerarkiv@Aalborg.dk).

## Not checked

Rigsarkivet's terms, closure periods and coverage of scans; civil registration other than marriages; Southern Jutland and its records; Faroe Islands and Greenland; newspapers; any API or download; MyHeritage and Findmypast terms.
