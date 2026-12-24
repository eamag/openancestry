# Ancestors from Ukraine

Checked 2026-12-23. Lines marked (bg) are background knowledge, not checked.

## First ask

Village (every spelling), religion, years, last residence. A US record naming only "Russia" or "Austria" is not enough to pick an archive.

## Empires, language, record type

- Russian Empire (most of today's Ukraine): church metrical books. Lutheran books of Gross-Liebental (1899, 1902 pages seen) are Russian, with each name repeated in German.
- (bg) Orthodox books there are in Russian or Church Slavonic; Catholic often Latin or Polish; Jewish often Russian and Hebrew.
- Austrian Galicia and Bukovina, Hungarian Transcarpathia (bg). Ukrainian Wikipedia says metrical books were usually Latin, names latinised (Theodorus = Fedir); it does not limit this clearly to a region.

## Dates and names

- Russia used the Julian calendar for these dates until 1918. Add 12 days before 1 March 1900 (Julian), 13 after. Keep the date as written too.
- (bg) Galicia: Roman Catholics used Gregorian, Greek Catholic and Orthodox dates may be Julian.
- German in Cyrillic: Іоаннъ = Johann, Іаковъ = Jakob, Гайдъ = Haid (Г for H). Search both scripts and old letters (ъ, і, ѣ).
- (bg) East Slavic records often give a patronymic (Ivanovych, -ivna) that is not a surname. The Lutheran pages seen had none.
- Names change: Gross-Liebental = Mariinske (Маріинское in the books) = today Velykodolynske. Archive may be in another region than the village: these Odesa district books are in the Kherson archive (ДАХеО).
- Record old district names (governorate, county, volost); today's raions differ (bg).

## Find a village in the Wikisource catalogue

- API, namespace 116 (Архів): `https://uk.wikisource.org/w/api.php?action=query&list=search&srsearch=Лібенталь&srnamespace=116&format=json`
- Try the short stem and hyphenated forms: "Лібенталь" found the books, "Гросслібенталь" found nothing.
- A hit on a list page (`Архів:ДАХеО/323/1`) shows all books of the opys. Case pages use `{{Архіви/справа}}`: назва, рік, примітки, sometimes link_FS and link_commons. The Commons file may sit only in примітки.
- Also search Commons files (namespace 6): `intitle:Лібенталь`. No hit is not proof that no book exists.

## One page image (never the whole PDF)

`https://commons.wikimedia.org/w/api.php?action=query&titles=File:NAME.pdf&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1691&iiurlparam=page40-1691px&format=json`

- Fetch `thumburl`. The width can come back smaller than asked (1280 px in this parish).
- One request at a time, a few seconds apart. On HTTP 429 wait for Retry-After. Search may answer "too busy": try later.
- PDF page is not the printed folio. Page order may not be date order (page 90 is 1902, page 150 is 1903).
- Read the licence on each file page.

## Sites

| Site                                                         | Mark                                | Terms page, what it says                                                                                                                                            |
| ------------------------------------------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| uk.wikisource.org                                            | agents allowed (API)                | https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use : no abusive automation; follow API etiquette and robot policy                                            |
| commons.wikimedia.org                                        | agents allowed (API)                | same terms                                                                                                                                                          |
| geneteka.genealodzy.pl (Polish index, has a Ukraine section) | agents allowed, single lookups only | https://geneteka.genealodzy.pl/ogenetece.php : free research and hobby use; no copying of a substantial part; automation not mentioned. robots.txt: Crawl-delay 120 |
| pra.in.ua (user-built person database)                       | link only                           | https://pra.in.ua/uk/privacypolicy : says nothing on automation or reuse                                                                                            |
| uaroots.com.ua (catalogue, indexes)                          | person only                         | https://uaroots.com.ua/robots.txt : disallows ClaudeBot, anthropic-ai, Claude-Web; `ai-train=no, use=reference`. Do not fetch                                       |
| familysearch.org                                             | link only                           | https://www.familysearch.org/en/legal/terms : returned 403 to a script, not read. A person opens it                                                                 |

## What may be copied

- Wikisource text: CC BY-SA 4.0, attribute and share alike.
- The three Gross-Liebental scans: marked PD-Ukraine. That template says US public domain also needs public domain in Ukraine before 1996 and no US registration.
- Names, dates and places read from a scan can be recorded with its address. Follow https://openancestry.org/records.md for living people.
- Do not copy databases from Geneteka, pra.in.ua, UaRoots or FamilySearch.

## Only a person can

Sign in to FamilySearch and view its films, read its terms, order copies or visit an archive, write to a researcher, confirm family stories.

## Not checked

Orthodox, Catholic, Jewish and Austrian books; Galician archives; marriage records of this parish; books 6 and 7 pages; FamilySearch holdings and terms; UaRoots contents and any terms page beyond robots.txt; forum rules of genealodzy.pl for Geneteka; wartime closures of Ukrainian archives.
