# Finding Polish ancestors (checked December 2026)

## First find the place

- Get the village, then its parish. Registers are filed by parish (or Jewish district), not by village.
- Parish catalogue: parafie.genealodzy.pl lists a parish's indexed years and Skanoteka scans.
- Take the village and spelling from US records (marriage, naturalization, draft card, passenger list).

## Partitions: language and record type

- Russian (Kingdom of Poland, includes Łomża and Suwałki): civil registration kept by the parish
  from 1808; Polish, then Russian from 1 January 1868.
- Prussian: German civil registry offices from 1 October 1874; before that, parish books.
- Austrian (Galicia): parish books, usually Latin (not checked).
- Jewish and other faiths may have their own registers.

## Which records, where

- Skanoteka has district -> set -> year or unit -> images. Years differ by parish; check each.
- Example: Czyżew (Łomża region), one book of births, marriages and deaths for every year
  1826-1918, https://metryki.genealodzy.pl/id834. The books for 1860-1900 are listed here (search with place=Czyżew).
- Nearby sets often start late: many Catholic ones in Kolno, Łomża and Grajewo districts
  begin around 1890 in Skanoteka. Earlier books may be at Szukaj w Archiwach (not checked).

## Sites

| Site                                     | Status                                                                                  | Terms page                                                   |
| ---------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| metryki.genealodzy.pl (Skanoteka, scans) | agents allowed to browse, 1 request per 60 s (robots.txt); link scans, do not copy them | none found: https://metryki.genealodzy.pl/robots.txt         |
| parafie.genealodzy.pl (parish catalogue) | agents allowed, 1 request per 60 s                                                      | https://parafie.genealodzy.pl/robots.txt                     |
| geneteka.genealodzy.pl (name index)      | link only                                                                               | no terms page found; robots.txt asks 120 s between requests  |
| szukajwarchiwach.gov.pl (State Archives) | person only (bot block on automated requests)                                           | https://www.szukajwarchiwach.gov.pl/en/ponowne-wykorzystanie |

## Geneteka

- Free index by surname and parish. The Polish Genealogical Society states it is the database
  producer under database protection law. Do not scrape or bulk copy it.
- Give the person the link to search. An index entry is a lead: check the scan.
- No entry does not mean no event; record the parish and years actually indexed.

## Traps

- Russian-era dates are often double, Julian and Gregorian: 12 days apart in the 19th century,
  13 from March 1900. Record what is written; put the Gregorian date in `iso`.
- Women's surnames change form: -ska/-cka for -ski/-cki; maiden forms in -ówna or -anka and
  married forms in -owa (not checked). Keep the form as written.
- A village is not its parish. Several places share a name (there are several Czyżew).
- Parishes split: Szczuczyn was a branch of Wąsosz until 1889.
- Russian spellings of Polish names vary when turned back into Latin letters.

## What may be copied

- State Archives reuse page, seen only as a search excerpt: copies on the website, "unless
  otherwise provided in the descriptions" (excerpt cut there), "may be used in any way,
  including downloading them ..., copying and otherwise distributing". A person must read the
  whole page, and the description and scan in question, before anything is copied.
- This does not cover Skanoteka: no reuse statement was found there. Link, do not republish.
- Facts you read (names, dates) go in records only under the rules in https://openancestry.org/records.md (nobody possibly alive).

## Only a person can do

- Open Szukaj w Archiwach, search by parish name, check the terms and download scans.
- Ask the Polish Genealogical Society about reusing Skanoteka images.
- Write to the archive, parish or civil registry office for books not online (not checked).

## Not checked

- The full reuse page and its FAQ; whether Szukaj w Archiwach has the Czyżew books.
- Whether any Czyżew scan opens and reads well; the language of each book.
- Galician record language, surname endings, office and parish request rules.
- FamilySearch, JewishGen/JRI-Poland, regional indexes, passenger list sites.
