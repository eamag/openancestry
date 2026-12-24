# Ireland

Checked 23 December 2026. Marks: **agents allowed**, **link only** (give the person the address), **person only** (blocked to agents).

## What was lost, what survives

- Census: 1901 and 1911 are the only complete ones before independence (whole island). 1926 (26 counties, not Northern Ireland) opened 18 April 2026.
- 1821-1851 returns were mostly destroyed in the Public Record Office fire of 1922. 1861 and 1871 were destroyed soon after collection; 1881 and 1891 were pulped in the First World War. No census in 1921.
- Fragments of 1821-1851 survive for parts of Antrim, Belfast, Cavan, Cork, Dublin city (heads' index only), Fermanagh, Galway, Offaly, Derry, Meath and Waterford.
- 1936, 1946 and part of 1951 are closed (held for the Central Statistics Office).
- Griffith's Valuation (1847-1864) is the usual mid-century substitute. It names occupiers only, not whole households.

## Where to search

### National Archives of Ireland: census. Agents allowed

- 1926: https://nationalarchives.ie/collections/search-the-1926-census/ (surname, first name, county, DED, townland)
- 1901, 1911: https://nationalarchives.ie/collections/search-the-census/
- 1821-1851: https://nationalarchives.ie/collections/search-the-census-c19/ (link only: reuse terms not checked)
- JSON behind the search pages (read from their script, undocumented, may change):
  - 1926: `https://c26-api.nationalarchives.ie/api/census/query_c26a?county=Mayo&townland__icontains=Dooniver&limit=100&offset=0`. robots.txt asks 6 s between requests.
  - 1901/1911: `https://api-census.nationalarchives.ie/census/query?census_year=1911&county=Mayo&townland__icontains=Dooniver&limit=100`. 1 s.
  - One household shares `image_group`. Also `ded__icontains`, `surname__icontains`.
- Form images: `.../search-the-1926-census/view-1926-pdf/?doc=<aform_name>` and `.../search-the-census/view-pdf/?doc=<image id>`.
- No full data file is offered. The search page script has a CSV export of results (not tried).
- 1926 gaps, from the Archives: about 3,000 people missing from the transcript at launch (some added since), weak data in Donegal, occupations and birthplaces standardised (birthplace only county or country).

### Civil records: https://www.irishgenealogy.ie Person only

- The site answered an automated request with a bot check (403). Do not work around it.
- From search results, not the site: images of births over 100 years old (from 1864), marriages over 75 (from 1845), deaths over 50 (from 1864).

### Catholic parish registers: https://registers.nli.ie Link only

- Images from microfilm, browsed by parish. The home page refused an automated request (403) and robots.txt shuts out several AI crawlers.
- Terms (not read): https://registers.nli.ie/terms_of_use_en

### Griffith's Valuation: https://griffiths.librariesireland.ie Link only

- Search by name or place. Moved here from askaboutireland.ie. robots.txt shuts out ClaudeBot and says no AI training.

### Virtual Record Treasury: https://virtualtreasury.ie Link only

- Reconstructs what was lost in 1922. robots.txt allows crawlers; terms (https://virtualtreasury.ie/terms-and-conditions) not read.

## Sites

| Site                                                 | Mark                    | Terms                                                                                                  |
| ---------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------ |
| nationalarchives.ie (census 1901, 1911, 1926)        | agents allowed          | https://nationalarchives.ie/help-with-research/copies-publication-and-copyright/permission-to-publish/ |
| www.irishgenealogy.ie (births, marriages, deaths)    | person only (bot check) | not read                                                                                               |
| registers.nli.ie (Catholic parish registers)         | link only               | https://registers.nli.ie/terms_of_use_en (not read)                                                    |
| griffiths.librariesireland.ie (Griffith's Valuation) | link only               | not read                                                                                               |
| virtualtreasury.ie (rebuilt from the 1922 fire)      | link only               | https://virtualtreasury.ie/terms-and-conditions (not read)                                             |

## What may be copied

- 1926: "All images and data from the 1926 Census may be used, shared, or adapted under the Creative Commons Attribution 4.0 International (CC BY 4.0) licence." Attribution wording and no paywalls: https://nationalarchives.ie/search-the-1926-census-2/permission-to-reuse-census-1926/
- 1901, 1911: "Digital images from the 1901 and 1911 Censuses ... may be used, shared, or adapted under the Creative Commons Attribution 4.0 International (CC BY 4.0) licence." Transcripts are mentioned only in the rules on marking changes, so link to them and don't copy them until the Archives confirm. https://nationalarchives.ie/help-with-research/copies-publication-and-copyright/permission-to-publish/
- The general site policy (https://nationalarchives.ie/site-usage-policy/) forbids extraction and reproduction of other site content. Do not copy anything beyond the census on the strength of the above.

## Traps (from 185 household returns in two Achill townlands)

- Ages drift by several years between censuses, in both directions. Search wide.
- Townland spellings change: Salia/Saulia, Bunacurry/Bunnacurry, Tonatanvally/Tontanavally, Bolinglana/Bollinglanna.
- District names change: Belfarsad is in DED "Corraun Achill" (1901), "Corraun" (1911), "Currane Achill" (1926). Search by townland.
- Try surnames with and without O' (both O'Malley and Malley occur). Try short forms: Thos, Pat, Kate, Maggie.
- The same names recur within one townland, and sons are named after fathers. Match a whole household, not one person, and check that every age fits. A missing husband may be away working.
- Irish-language forms exist in 1926; the Archives transcribed names first. Try the Irish form of a name too (not tested).

## Only a person can do

- Search irishgenealogy.ie and pass any bot check; browse parish registers; order copies from the Archives; ask the Archives to correct a transcript ("Request an Update" on a 1926 record).

## Not checked

- Terms of irishgenealogy.ie, the parish registers and the Virtual Treasury; Northern Ireland (PRONI, GRONI); RootsIreland and other paid sites; Tithe Applotment Books; wills; land, military, emigration and school records; the 1841/1851 pension search forms (seen in a search result only); Irish-language name equivalents.
