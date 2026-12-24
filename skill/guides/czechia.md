# Finding Czech ancestors (about 1700-1950)

Checked 24 December 2026.

## Sites

| Site                                                                         | Mark                                                              | Terms                                                                                                                                                                                                                                                                                                         |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| mza.cz/actapublica (Moravian Land Archive, Brno: church and civil registers) | agents allowed (look only; do not republish scans)                | https://www.mza.cz/actapublica/page/view/podminky-uziti-sluzeb : "Je zakázáno digitalizované materiály umísťovat na jiných internetových stránkách" without the owner's written consent. https://www.mza.cz/robots.txt blocks only WordPress folders. The old address actapublica.eu returns a Cloudflare 403 |
| mza.cz/scitacioperaty (Moravian censuses)                                    | agents allowed (viewing only)                                     | https://www.mza.cz/scitacioperaty/page/view/help : "určena výhradně pro prohlížení pořízených snímků" (only for viewing the images)                                                                                                                                                                           |
| portafontium.eu (West Bohemia; Plzeň archive)                                | agents allowed (personal use; wait 10 s)                          | https://www.portafontium.eu/terms-of-use : use of copies outside the database "není dovoleno", except under § 92 of the copyright act (personal, scientific, teaching). robots.txt: "Crawl-delay: 10"                                                                                                         |
| ebadatelna.soapraha.cz (Central Bohemia)                                     | link only (no scan downloads; robots.txt asks agents to stay out) | no terms page found. https://ebadatelna.soapraha.cz/robots.txt bans ClaudeBot ("Disallow: /") and for others says "zákaz stahování digitalizátů" (no scan downloads)                                                                                                                                          |
| digi.ceskearchivy.cz (South Bohemia, Třeboň)                                 | link only (robots.txt asks agents to stay out)                    | terms not read. https://digi.ceskearchivy.cz/robots.txt : "Disallow: /"                                                                                                                                                                                                                                       |
| digi.archives.cz (North Moravia and Silesia, Opava)                          | person only                                                       | terms not read. robots.txt "Disallow: /"; bot check (Radware)                                                                                                                                                                                                                                                 |
| vademecum.soalitomerice.cz (North Bohemia)                                   | person only                                                       | terms not read. Bot check: https://digi.soalitomerice.cz/digitalnibadatelna/human/challenge                                                                                                                                                                                                                   |
| katalog.ahmp.cz (Prague City Archives)                                       | person only                                                       | terms not read. Bot check: https://digi.ahmp.cz/pragapublica/human/challenge                                                                                                                                                                                                                                  |
| aron.vychodoceskearchivy.cz (East Bohemia)                                   | link only                                                         | terms not read (page needs JavaScript)                                                                                                                                                                                                                                                                        |
| na.gov.cz (National Archives, information pages)                             | link only                                                         | no terms page found. https://na.gov.cz/robots.txt : "Disallow:" (nothing blocked)                                                                                                                                                                                                                             |
| vademecum.nacr.cz, digitalnibadatelna.nacr.cz, digi.nacr.cz (its databases)  | link only (robots.txt asks agents to stay out)                    | terms not read. Each robots.txt: "Disallow: /"                                                                                                                                                                                                                                                                |
| vuapraha.cz (Military History Archive)                                       | link only                                                         | terms not read. https://www.vuapraha.cz/robots.txt : "Allow: /"                                                                                                                                                                                                                                               |
| FamilySearch                                                                 | person only                                                       | https://www.familysearch.org/en/legal/terms : text not read (needs JavaScript). robots.txt: "Disallow: /search/all-collections/results/"                                                                                                                                                                      |
| public-juling.de/passagierlisten (Bremen passenger lists)                    | agents allowed                                                    | https://www.public-juling.de/passagierlisten/ : "Creative Commons Namensnennung 4.0 International Lizenz" (credit the source). No robots.txt                                                                                                                                                                  |
| heritage.statueofliberty.org / Ellis Island                                  | person only                                                       | https://www.statueofliberty.org/wp-content/uploads/2026/06/terms-of-use_combined_final_2.html : no "robot, spider, site search/retrieval application"                                                                                                                                                         |
| castlegarden.org (New York arrivals 1820-1892)                               | link only                                                         | terms not read. robots.txt: "search=yes,ai-train=no,use=reference"                                                                                                                                                                                                                                            |
| jewishgen.org                                                                | link only                                                         | https://www.jewishgen.org/JewishGen/terms.html : "We are updating the JewishGen Terms of Use" (no terms now)                                                                                                                                                                                                  |
| Ancestry, MyHeritage, Findmypast (paid)                                      | person only                                                       | bot blocks on Ancestry and Findmypast; MyHeritage terms not read                                                                                                                                                                                                                                              |

## Which records

- Church registers (matriky): baptisms, marriages, deaths. FamilySearch's wiki lists its Czech church books as 1552-1963; start years vary by parish.
- East Bohemia and Moravia-Silesia have their own archive sites (above).
- Under the Records Act, eBadatelna says, birth registers reach the archive 100 years after the last entry, marriage and death registers after 75. Newer ones stay with the register office.
- Censuses: 1857-1921 in Moravia (MZA). FamilySearch lists censuses and inhabitant registers 1843-1921.
- Jewish registers 1784-1949: the National Archives says all its volumes were digitised in 2011, shown in its VadeMeCum: https://na.gov.cz/verejnost/badatelna/digitalni-badatelna/zidovske-matriky
- Prague residents: police registration forms (konskripce), over 2 million name entries, about 1850-1914: http://digi.nacr.cz/prihlasky2/ (a person must search it).
- Soldiers: military registers are digitised; many First World War death registers are online: https://www.vuapraha.cz/vojensky-historicky-archiv/vojenske-matriky/
- Emigrants: Bremen lists (738,102 records in the database), Castle Garden, Ellis Island.

## Find place and person

1. Get the village and district from family papers, arrival records or a census. Then pick the archive for that region.
2. Moravia, registers by village (opened; Czech, German or historical name): `https://www.mza.cz/actapublica/matrika/hledani_obec?search_by_obec=Lhota`
3. West Bohemia, by place (opened): `https://www.portafontium.eu/searching/all?search_api_views_fulltext_1=Lhota`
   The first field is the place (Místo). Results show the parish book and its years.
4. Moravian censuses: search by village at https://www.mza.cz/scitacioperaty/digisada/search (opened; the form posts, so there is no search link).
5. Bremen: the surname form at https://www.public-juling.de/passagierlisten/ should lead to `listen.php?nachname=...`. Two test searches showed no result rows, so it is not verified.
6. Read the scan of the register, not only an index.

## Traps

- One village name can be in many places (Lhota). Check the district and parish.
- Places have Czech and German names; search both.
- The National Archives page on Jewish registers also links to badatelna.eu. That domain now shows casino articles. Do not use it.
- Castle Garden's search returned an error on the test.

## What may be copied

- Moravian Land Archive scans: do not publish without the archive owner's written consent.
- Porta fontium scans: personal, scientific or teaching use, naming the source.
- Bremen lists: CC BY 4.0, with credit.
- Other sites: link only. Facts you read may be noted with their source.
- Never publish anyone who may be alive.

## Only a person can do

- Open the archives marked "person only", and search FamilySearch, Ellis Island and the paid sites.
- Ask a register office or archive for recent records.

## Not checked

Terms marked "not read" above; reading the Latin and German scripts; Hamburg passenger lists; Austrian or Czech passport and emigration permit files; land records; the VÚA databases and kramerius.army.cz; any public API or download.
