# Sweden: church books before 1900s emigration

Checked in December 2026 on one parish, Långasjö (Kronoberg), at the National Archives (Riksarkivet).

## Sites

| Site                                        | Use                                                                       | Terms                                                          |
| ------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------- |
| data.riksarkivet.se (search, catalogue)     | agents allowed                                                            | https://sok.riksarkivet.se/en/data-api/api/anvandarvillkor-api |
| lbiiif.riksarkivet.se (page images)         | agents allowed                                                            | same                                                           |
| oai-pmh.riksarkivet.se (catalogue metadata) | agents allowed                                                            | same                                                           |
| sok.riksarkivet.se (website, image viewer)  | link only: its robots.txt bars AI agents, so give the address to a person | https://sok.riksarkivet.se/robots.txt                          |

No key is needed. Most scans are Public Domain Mark, catalogue data mostly CC0; check each item. The APIs return only material older than 110 years or cleared under GDPR. Never publish anyone who may be alive (https://openancestry.org/records.md). Two requests per second at most.

## Find parish, volume, image

1. `https://data.riksarkivet.se/api/records?place=<parish>&type=Volume&max=100&offset=0` (add `only_digitised_materials=true`). Keep hits under `<parish> kyrkoarkiv`; other archives and index rows are mixed in. Långasjö is SE/VALA/00234.
2. `https://lbiiif.riksarkivet.se/collection/arkiv/<id>` lists a volume's open manifests (`.../arkis!00014301/manifest`).
3. Page image: `https://lbiiif.riksarkivet.se/arkis!00014301_00010/full/max/0/default.jpg` (or `/full/1200,/0/` for a small one).
4. Empty list: the images are not open to agents (the manifest answers 403). `https://oai-pmh.riksarkivet.se/OAI/?verb=GetRecord&identifier=<reference>&metadataPrefix=oai_ape_ead` gives the viewer number (C0024964). A person opens `https://sok.riksarkivet.se/bildvisning/C0024964`.

## Books of Långasjö

| Series     | Book                                           | Years                 | Open images        | Person only |
| ---------- | ---------------------------------------------- | --------------------- | ------------------ | ----------- |
| A I        | household examination (husförhörslängd)        | 1699-1895             | none               | A I/1-23    |
| A II a     | parish book (församlingsbok), successor of A I | 1896-1947             | a/1-7              |             |
| B I / B II | moved in / moved out                           | 1831-1947 / 1895-1947 | B I/2-4, B II/1-2  | B I/1       |
| C I        | births and baptisms                            | 1698-1944             | C I/5-7 (1861 on)  | C I/1-4     |
| D II       | communion lists                                | 1839-1891             | D II/4-8 (1861 on) | D II/1-3    |
| E I        | banns and marriages                            | 1831-1942             | E I/2-3 (1861 on)  | E I/1       |
| F I        | deaths and burials                             | 1831-1945             | F I/2-3 (1861 on)  | F I/1       |

Series A IV c "emigrantregister" is for 1947-1991 and has no scanned volume. For leavers before 1895, try A I (not checked).

## Follow a family

1. Moving-out list (B II) columns: number, date, name, birth, men, women, farm, **page in the parish book**, destination, notes.
2. Open that page in A II a of the same years (B II 1895-1901 matches A II a/1). Image number is not page number: offsets from -3 to +5 were seen. Fetch one near it and read the printed number.
3. The household page gives each member's birth date and parish, marriage date, where from and where to (`p. 517 02 17/11` = page 517, 17 Nov 1902), and death.
4. Match on exact birth date plus farm. Clerks miscopy: one emigrant has her sister's birth date in B II/1. Two leavers noted in A II a were not on the list page for that date, so read both.
5. Go back through A I by the birth year, then to C I for the baptism.

## Reading the pages

- `75 3/4` = born 3 April 1875: year, then day/month. `98 26/8` = 26 August 1898. A struck-through name has left or died.
- Patronymics: Oskar Albin, son of Frans Gustaf Petersson, is **Fransson**. Daughters are -sdotter (often `-sdr`), and wives keep it. Some take a new surname (Fri, Rolf, Wärn).
- h. / hustru wife; s. son; d. daughter; `do` or `"` ditto; h.v.s., h.v.d. son, daughter living at home (our expansion)
- dräng farmhand; piga maid; arb. worker; inhyses lodger; undthj. retired on the farm; f.d. sold. former soldier
- nygift newly married; enka widow; enkl. widower; frikallad exempt from military service
- med familj, med barn with family, with children; M:s i 1 g. husband's child of first marriage (our expansion)
- Sthm Stockholm; Dmk Denmark; N. Amerika North America; O.B. (obefintlig) whereabouts unknown
- -l. / län county (Blek., Kalm., Malmöh.); Ngd, Sgd, Wgd, Ögd north, south, west, east part of a farm
- Kgl. tillstånd att emigrera: royal permit to emigrate (seen for young men, with a military number)

## Only a person can do

- View the volumes marked "person only". (The search API also returns some name-index rows.)
- Living relatives, DNA, anything behind a login or captcha.

## Not checked

Whether the closed volumes need a login or payment; ArkivDigital, Emibas, passenger lists and police emigration registers, DISBYT; the population extracts (SCB); other parishes; A II a/2 onwards and the books other than A II a and B II inside.
