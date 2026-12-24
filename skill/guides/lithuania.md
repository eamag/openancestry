# Finding Lithuanian ancestors (about 1700-1950)

Checked 24 December 2026.

## Sites

| Site                                                                                                           | Mark                                            | Terms                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| epaveldas.lt (National Library portal: scans, including church books from the State Historical Archives, LVIA) | link only (no rule on automation found)         | https://www.epaveldas.lt/site/content (FAQ text): an object with no copyright "galima naudoti (viešai skelbti, atkurti) nurodant naudojamo objekto šaltinį" (may be published and copied, naming the source); "Kitu atveju būtinas raštiškas institucijos ... leidimas" (otherwise written permission of the holding institution). Check each object's licence. /robots.txt returns the site's page, not a robots file |
| ekultura.lt (platform epaveldas says it is moving to)                                                          | person only (bot check, 403)                    | not read: https://ekultura.lt/                                                                                                                                                                                                                                                                                                                                                                                         |
| archyvai.lt, eais.archyvai.lt, lvia.archyvai.lrv.lt (state archives, LVIA)                                     | person only (bot check, 403 "Just a moment...") | not read                                                                                                                                                                                                                                                                                                                                                                                                               |
| genocid.lt (Genocide and Resistance Research Centre)                                                           | person only (bot check, 403)                    | not read: https://www.genocid.lt/                                                                                                                                                                                                                                                                                                                                                                                      |
| geneteka.genealodzy.pl (free Polish index with a Lithuania section)                                            | link only                                       | no terms page found. https://geneteka.genealodzy.pl/robots.txt : "Crawl-delay: 120"                                                                                                                                                                                                                                                                                                                                    |
| litvaksig.org (Jewish records, All Lithuania Database)                                                         | link only                                       | https://www.litvaksig.org/terms-and-conditions : "The Site is the property of LitvakSIG and is protected by United States and international copyright, trademark, and other applicable laws." robots.txt: "Crawl-delay: 10"                                                                                                                                                                                            |
| jewishgen.org (Jewish databases; runs the LitvakSIG search)                                                    | link only                                       | https://www.jewishgen.org/JewishGen/terms.html : "Our Terms of Use are being updated". robots.txt: "Crawl-delay: 2"                                                                                                                                                                                                                                                                                                    |
| cemety.lt (Lithuanian graves)                                                                                  | link only                                       | https://cemety.lt/privacy-policy (privacy policy and service rules): no rule on copying or automation found. robots.txt: "Allow: /"                                                                                                                                                                                                                                                                                    |
| familysearch.org (wiki, catalog, records)                                                                      | link only                                       | terms not read (https://www.familysearch.org/en/legal/terms shows no text without a browser). robots.txt: "Disallow: /ark:/61903/1:" and "Disallow: /search/all-collections/results/"                                                                                                                                                                                                                                  |
| heritage.statueofliberty.org (Ellis Island passengers)                                                         | person only (terms)                             | https://www.statueofliberty.org/wp-content/uploads/2026/06/terms-of-use_combined_final_2.html : use is allowed "but not through scraping, spidering, crawling or other technology or software used to access data without our express written consent"                                                                                                                                                                 |
| collections.arolsen-archives.org (war and displaced persons)                                                   | link only                                       | https://collections.arolsen-archives.org/en/terms-of-use : not read (needs a browser). robots.txt: "Allow: /"                                                                                                                                                                                                                                                                                                          |

Paid: Ancestry (person only, 403 to scripts), MyHeritage (link only, terms not read), Findmypast (not checked) all have Lithuanian or related collections listed on the FamilySearch wiki.

## Which records

Dates here come from the FamilySearch wiki (https://www.familysearch.org/en/wiki/Lithuania_Church_Records and the Census page), not from the archives.

- Church books (metrikų knygos): Roman Catholic from as early as 1613, Lutheran/Protestant from 1641, Russian Orthodox from 1722, Greek Catholic from 1796, Old Believers from 1874. Jewish registers were required from 1835; earlier Jews may appear in other churches' books.
- Copies went to church courts (Jewish copies to the town council): Catholic copies from 1826, Lutheran from 1833. A copy may survive where the book did not.
- Language: mostly Russian; also Latin, German, Polish and Hebrew. Lithuanian only in the 20th century.
- Main place: LVIA in Vilnius. Some books are in Belarus (Minsk, Grodno) or Polish archives. Recent books may still be with the parish or diocese.
- State civil registration began in 1940. In the Klaipėda (Memel) area there are Prussian civil records from 1874.
- Lists of people: revision lists (tax and conscription), then family lists 1860-1920 (patchy, about 30% coverage). 1897 census: only a remnant at LVIA.
- LitvakSIG's Jewish databases also include internal passports, household registers and tax and voter lists. Its collections on MyHeritage run from 1795 to 1955.
- Emigration: the wiki points mostly to arrival and transit sources (Hamburg lists 1850-1934, UK and US lists), plus a Lithuanian German emigrant card file 1750-1938 and EWZ files 1940-1941. Klaipėda Regional Archives has some port records from 1924.
- Soviet deportations 1940-1953: the wiki lists a database of the repressed; the Centre's site is blocked to scripts.

## Find place and person

1. Get the town, parish or shtetl from family papers or arrival records first. Note its Lithuanian, Polish, Russian and Yiddish forms.
2. Geneteka's Lithuania region (opened) lists parishes as Polish-Lithuanian name pairs with years: `https://geneteka.genealodzy.pl/index.php?op=gt&lang=pol&w=23lt`
3. Surname search there (page opened; rows load by script, so the hits were not checked): `https://geneteka.genealodzy.pl/index.php?op=gt&lang=pol&w=23lt&bdm=B&search_lastname=Kowalski`
4. Graves (opened, "100+" results): `https://cemety.lt/public/deceaseds?q=Jonas+Kazlauskas`
5. Jewish families: the search form at https://www.litvaksig.org/all-lithuania-database/search-ald/ (opened; it posts to JewishGen, so there is no search link; not submitted). It searches surname, given name, town and comments, with sound-alike options.
6. Church book scans: the epaveldas FAQ says to use the detailed search, choose the provider "Lietuvos valstybės istorijos archyvas" and search. Entry: https://www.epaveldas.lt/search (not tried).
7. If a Catholic book on epaveldas shows only a cover, the FAQ says to open "Objekto duomenys", then "Daugiau informacijos", and scroll down for the whole document.
8. Read the scan, not only the index.

## Traps

- epaveldas says (24 December 2026) that data is moving to ekultura.lt, user logins are off and the portal may be unreliable.
- One place has several names (Kowno-Kaunas, Poniewież-Panevėžys). Search each.
- A parish listed in an index covers only the years shown (Poniewież baptisms on Geneteka: 1802-1805). No hit does not mean no record.
- Church entries in Russian or Latin give names in that language's forms and grammatical cases (parents' names are often in the genitive).
- Family lists miss many people: some avoided being counted to escape tax or conscription.
- Jewish databases do not cover Christian families.

## What may be copied

- epaveldas objects: follow the licence shown on each. Out-of-copyright objects may be reused naming epaveldas.lt; some marks allow non-commercial use only.
- Indexes (Geneteka, LitvakSIG, JewishGen, cemety, FamilySearch): no reuse permission found. Link, do not copy in bulk. Record the facts for your own person and cite the source.
- Never publish anyone who may be alive (https://openancestry.org/records.md).

## Only a person can do

- Search the archives' catalog (eais.archyvai.lt), read LVIA's notice on its records at FamilySearch (https://lvia.archyvai.lrv.lt/en/news/regarding-access-to-the-lithuanian-state-historical-archives-documents-on-the-familysearch-platform-7X/), and order research from the archives.
- Open ekultura.lt, genocid.lt and Ancestry.
- Search Ellis Island passengers.
- Write to the parish or diocese for recent books. The epaveldas FAQ also gives lvat@archyvai.lt (Office of the Chief Archivist) for information about persons.

## Not checked

Any public API or bulk download; the archives' own terms, fees and catalog; Kaunas, Central (LCVA) and Special archives; Lithuanian emigration passports; military, court, land and probate records; newspapers; MACEVA Jewish gravestones; Polish and Belarusian archive sites (including the Suwałki region); Latvian border parishes; naming rules (surname endings for women, spelling changes, calendar); Arolsen and MyHeritage terms.
