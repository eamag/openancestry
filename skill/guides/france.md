# Finding French ancestors (about 1700-1950)

Checked 24 December 2026.

## Sites

| Site                                                                     | Mark                                                  | Terms                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| memoiredeshommes.defense.gouv.fr (war dead and soldiers)                 | agents allowed                                        | https://www.memoiredeshommes.defense.gouv.fr/mentions-legales : "peuvent être librement réutilisées" (Etalab open licence 2), cite "Site Mémoire des hommes, Cote du document". No rule on automation seen. robots.txt bars /_arkotheque/ and /tags/                      |
| data.gouv.fr, "Fichier des personnes décédées" (INSEE deaths from 1970)  | agents allowed                                        | https://www.data.gouv.fr/api/1/datasets/fichier-des-personnes-decedees/ : licence "lov2"; heirs may object to further spreading ("peuvent cependant faire opposition à la rediffusion de ces données"); republishers must leave out the deaths in INSEE's opposition file |
| archives.cotesdarmor.fr (one departmental archive)                       | agents allowed                                        | https://archives.cotesdarmor.fr/reproduction-et-reutilisation-des-documents : reuse of images "est libre et gratuite", except mass commercial reuse and other listed cases. robots.txt bars /search/. Its record viewer was not checked                                   |
| archives-nationales.culture.gouv.fr (National Archives)                  | link only for its search (robots.txt bars /recherche) | https://www.archives-nationales.culture.gouv.fr/mentions-legales : "libre réutilisation à des fins commerciales ou non" for public information, with conditions; FamilySearch has 15-year exclusivity on some series                                                      |
| siv.archives-nationales.culture.gouv.fr (National Archives finding aids) | link only                                             | robots.txt: "Disallow: /". Terms not read                                                                                                                                                                                                                                 |
| leonore.archives-nationales.culture.gouv.fr (Legion of Honour files)     | link only                                             | no terms page found. robots.txt bars the surname and birthplace lists                                                                                                                                                                                                     |
| archives.paris.fr (Paris)                                                | link only                                             | https://archives.paris.fr/mentions-legales : no reuse rule found in the text                                                                                                                                                                                              |
| deces.matchid.io (search over the INSEE deaths)                          | link only                                             | no terms page found. robots.txt bars only AhrefsBot                                                                                                                                                                                                                       |
| familysearch.org (free index and images)                                 | link only                                             | https://www.familysearch.org/en/legal/terms : not read (needs JavaScript)                                                                                                                                                                                                 |
| myheritage.com (paid)                                                    | link only                                             | terms page came in German only, not read in full. robots.txt has extra bans for ClaudeBot and other AI agents (/family-trees/, /names, more)                                                                                                                              |
| filae.com (paid French indexes)                                          | person only                                           | https://www.filae.com/ressources/conditions-generales-de-vente : "Bots, crawlers, spiders, dataminers, logiciels de scraping et autres outils d'accès automatique sont expressément interdits"                                                                            |
| geneanet.org (volunteer trees and indexes)                               | person only (bot check)                               | https://www.geneanet.org/legal/ and robots.txt: "Just a moment..." challenge, not read                                                                                                                                                                                    |
| francearchives.gouv.fr (national archive portal)                         | person only (bot check)                               | robots.txt: "This website requires JS enabled and cookies". Not read                                                                                                                                                                                                      |
| recherche-anom.culture.gouv.fr (overseas archives)                       | person only (bot check)                               | home page: "Making sure you're not a bot!" (Anubis, against AI scraping)                                                                                                                                                                                                  |
| archives67.alsace.eu (Bas-Rhin)                                          | person only (bot check)                               | same Anubis page at https://archives67.alsace.eu/                                                                                                                                                                                                                         |
| gallica.bnf.fr (national library scans)                                  | person only (blocked)                                 | https://gallica.bnf.fr/robots.txt : 403 "Attention Required!"                                                                                                                                                                                                             |
| archives.le64.fr (Pyrénées-Atlantiques)                                  | person only (blocked)                                 | https://archives.le64.fr/robots.txt : "Attack detected"                                                                                                                                                                                                                   |
| ancestry.com (paid)                                                      | person only (blocked)                                 | https://www.ancestry.com/c/legal/termsandconditions : 403 "Access denied", not read                                                                                                                                                                                       |

## Which records

From the FamilySearch wiki (pages France_Civil_Registration, France_Church_Records, France_Emigration_and_Immigration):

- Civil registration (état civil) of births, marriages and deaths starts in 1792. Two copies were made: town hall (mairie) and departmental archive.
- Before 1792 use parish registers, usually in the departmental archives. Many parishes have gaps, especially before 1736. The clergy kept registers after 1792 too.
- Indexes: yearly, and ten-year tables (tables décennales), by surname.
- The wiki says records under 100 years old are closed, with certificates only for direct relatives. Current French law was not checked and may differ.
- Protestants have their own registers. FamilySearch lists a national Protestant collection, 1536-1897.
- Emigration records (passports, permissions) are very incomplete and mostly unindexed. Listed: Alsace emigrant registers 1817-1866 (FamilySearch), Hamburg passenger lists from 1850, and arrival lists abroad. A Le Havre passenger card index, 1780-1840, is searched by post by the Groupement Généalogique du Havre et de Seine-Maritime.
- Soldiers: Mémoire des hommes has separate databases by war (First and Second World War, Indochina, Korea, North Africa).

## Find place and person

1. Get the town (commune) and department from family papers or records abroad. Without them the registers are hard to use: there is no single national register.
2. Town to department (opened; terms not read): `https://geo.api.gouv.fr/communes?nom=Saint-Martin&limit=3&fields=nom,code,departement`
3. Old or vanished communes (opened; terms not read): the A-Z index at http://cassini.ehess.fr/fr/html/6d_index.html
4. Go to that department's archive site and browse the commune's registers: yearly or ten-year table first, then the act. Each department has its own site and rules.
5. Soldiers: the cross-database search form (opened, no search run): https://www.memoiredeshommes.defense.gouv.fr/recherche-globale/rechercher-dans-les-bases-nominatives
6. Deaths since 1970, useful for working back to a birth before 1950 (opened, total 119): `https://deces.matchid.io/deces/api/v1/search?firstName=Jean&lastName=Martin&birthDate=1910&size=1`
   It is matchID's site, so open only what your person needs; for bulk use take the file from data.gouv.fr.

## Traps

- A fire in 1871 destroyed almost all Paris civil registers before 1860. Only part (about 2.7 of 8 million records) was reconstructed.
- Look for the mother's maiden surname; early parish entries may omit it, or even her given name.
- Spelling was affected by local dialects.
- Language: Latin or French in Catholic registers; German in some Alsace-Lorraine and Protestant ones; Italian in some from Nice and Corsica.
- Savoie and Nice were French 1792-1814 and permanently after 1860; in between use church records.
- A village may belong to a larger commune; big cities have several registration districts.

## What may be copied

- Mémoire des hommes: yes, with source and reference, unaltered, stating the date of last update.
- INSEE death file: open licence, but anyone republishing it must leave out the deaths in INSEE's opposition file. Check it before copying any entry.
- National Archives and Côtes-d'Armor: public information and images may be reused under the conditions on their pages; read them first. Do not assume another department has the same rules.
- Filae, Geneanet and other sites above marked link only or person only: link, do not copy.
- Never publish anyone who may be alive.

## Only a person can do

- Search Filae, Geneanet, FranceArchives, ANOM, Gallica, Ancestry and the archives of Bas-Rhin and Pyrénées-Atlantiques in a browser.
- Write to a mairie or departmental archive, or to the Le Havre society.

## Not checked

Most of the departmental archives (archives.nord.fr did not connect); Paris register viewer; French calendar of 1793-1805 (Republican dates); current closure periods; naming customs; FamilySearch terms; Findmypast; whether any site offers an API, other than those above; probate, notary, census and land records.
