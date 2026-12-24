# Finding Norwegian ancestors (about 1700-1950)

Checked 24 December 2026.

## Sites

| Site                                                                   | Mark                                                                                     | Terms                                                                                                                                                                                                                                                |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| digitalarkivet.no (National Archives: scans, searchable records)       | agents allowed (robots.txt asks AI agents to stay out; open only what your person needs) | https://www.digitalarkivet.no/content/1570/videreformidling-av-skannede-dokumenter : open scans "kan disse fritt brukes videre både i trykksaker og på internett" (free to reuse in print and online); name the archive. No rule on automation found |
| nb.no (National Library: books, newspapers, API at api.nb.no)          | agents allowed                                                                           | https://www.nb.no/lisens/ : every item has its own mark, from public domain to closed. No rule on automation found                                                                                                                                   |
| histreg.no (Historical Population Register, linked lives)              | link only (no reuse terms found)                                                         | https://home.nr.no/~holden/HBR-Personvernerklering.pdf : privacy statement; no linking of living people; says nothing on copying. robots.txt asks 10 s between requests                                                                              |
| histlab.uit.no (Norwegian Historical Data Centre, formerly rhd.uit.no) | link only                                                                                | https://histlab.uit.no/forskningsdata.html : delivered research data is "kun tillatt til eget bruk" (own use only), publishing needs written consent; no terms seen for the search pages                                                             |
| dokpro.uio.no (Oluf Rygh, Norwegian farm names)                        | link only                                                                                | not read (no terms page found)                                                                                                                                                                                                                       |
| slektogdata.no (Slekt og Data genealogy society, gravestones)          | person only (bot check)                                                                  | not read                                                                                                                                                                                                                                             |

## Which records

- Church books (kirkebøker): oldest is 1623, common from about 1720. Baptisms, confirmations, marriages, deaths, moves in and out; people outside the state church until about 1930. A clerk's copy (klokkerbok) can replace a lost book.
- The National Archives says all deposited parish registers up to the 1930s are scanned. Books stay with the parish for 80 years after the last entry.
- Newer scans without a page index are closed for 100 years from the book's last year, except birth registers ending by 1929: https://www.digitalarkivet.no/content/1698/skanna-kirkeb%C3%B8ker-publiseres-inntil-videre-uten-indeksering
- Censuses with names, open: 1801, 1865, 1875, 1891, 1900, 1910, 1920. Some local and town censuses too. 1663-66 and 1701 list mainly males. 1769 and 1815-1855 are mostly counts only.
- Some districts are missing, for example Holt and Maridalen in 1801, Gol and Holtålen in 1865, Hattfjelldal in 1875. List: https://home.nr.no/~holden/HBR-kilder.pdf
- Emigrants: police emigration protocols from 1867, mostly online up to about 1930. Police kept them until about 1970. Foreigners were not registered. Before 1867 try the church book's moving-out list.
- Passenger lists are mostly in the arrival country (USA from 1820, Canada from 1865). Norwegians began leaving in 1825.
- Probate (skifte): under "Court and probate records" at Digitalarkivet; HistLab has a partial index. Start years not checked.

## Find parish, farm and person

1. Get the Norwegian farm or parish from family papers, US records or the emigration protocol.
2. Sources for a place (opened): `https://www.digitalarkivet.no/en/search/sources?s=Fluberg` lists church books and censuses.
3. Person search (opened, 3,579 hits): `https://www.digitalarkivet.no/en/search/persons/advanced?s=&firstname=Ole&lastname=Olsen&birth_year_from=1850&birth_year_to=1850`
   Without `/advanced`, `firstname` and `lastname` are ignored and you get unfiltered hits.
4. Read the scan, not only the transcript. Viewer example (opened): `https://media.digitalarkivet.no/view/5069/74973/1`. The page names the image at `urn.digitalarkivet.no/URN:NBN:...jpg`.
5. Farm names (opened): `https://www.dokpro.uio.no/perl/navnegransking/rygh_ng/rygh_soek.prl?s=e&GNAVN=Haug&start=Search`. Narrow with `AMT`, `HERRED`, `SOGN`, `GNR`. Old county names; no Finnmark.
6. Newspapers and books (opened): `https://api.nb.no/catalog/v1/items?q=%22Ole+Olsen%22&size=1&filter=mediatype:aviser`. Check `accessInfo` on each hit. Newspapers 90 years or older are open to all. Many books open only from Norway.
7. Linked lives: the search form at https://histreg.no/index.php/search (opened; it posts, so there is no search link). Its links are partly made by machine: check each one in the sources.
8. More indexes, many for northern Norway only: https://histlab.uit.no/sok.html (opened). Cite "Norsk historisk befolkningsregister, HistLab, UiT Norges arktiske universitet".

## Traps

- Names are given name, patronymic, farm: Peder Johnsen Berg is Peder, son of John, living at Berg. His daughter is -datter, his children are Pedersen/Pedersdatter.
- The farm name is an address and changes when the person moves. Fixed family names became compulsory in 1925. In America -sen often became -son.
- Spelling varies (Peder, Petter, Per). Search patterns and name variants, and leave out the surname if needed.
- Source pages file places by the municipality of 1947, which may differ from the parish then or the municipality now.
- A marriage is usually in the bride's home parish.
- A census age or birth place can be wrong. Confirm with the baptism.

## What may be copied

- Open scans from Digitalarkivet: yes, naming the archive. Closed ones you were given access to: no.
- No licence was found for its searchable records as a whole. Church book transcripts marked "License: Ancestry, MyHeritage og FamilySearch" belong to that project: do not bulk copy. They have many errors, and error reports on them are closed.
- Never publish anyone who may be alive (https://openancestry.org/records.md).

## Only a person can do

- Open slektogdata.no and search the gravestones.
- Sign in to report errors, ask for access to closed material, or write to the parish for recent books.

## Not checked

Digitalarkivet's new site (nye.digitalarkivet.no); any public API or download of its records; probate, land and military records; Arkivverket/Nasjonalarkivet's own website terms; emigration from before 1867; Sami and Kven naming; FamilySearch, Ancestry and norwayheritage.com.
