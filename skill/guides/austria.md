# Finding Austrian ancestors (about 1700-1950)

Checked 24 December 2026.

## Sites

| Site                                                                                 | Mark                                                                              | Terms                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data.matricula-online.eu (Matricula: church-book scans, Austria and other countries) | person only (terms ban scripts and AI agents)                                     | https://data.matricula-online.eu/en/nutzungsbedingungen/ : "Any automated or systematic retrieval is prohibited, in particular by scripts, crawlers, scrapers, headless browsers or AI agents". Images are CC BY-NC-ND 2.0; "baptismal registers are therefore locked for a period of 100 years. Registers for marriages and deaths are available up until the year 1938 where they exist." robots.txt disallows search pages and blocks GPTBot, ClaudeBot, CCBot and others |
| matriken.tirol.gv.at (Matriken Tirol Online, Tiroler Landesarchiv)                   | link only (no republishing without consent; robots.txt asks crawlers to stay out) | https://matriken.tirol.gv.at/robots.txt : for "User-agent: *" only a few pages are allowed, then "Disallow: /". https://matriken.tirol.gv.at/view/777476 (PDF): "Sämtliche Bilder und Daten dürfen ausschließlich für wissenschaftliche und private Zwecke ... genutzt werden"; reproduction or publication needs "schriftliche Zustimmung der Diözese Innsbruck bzw. der Erzdiözese Salzburg"                                                                               |
| oesta.gv.at (Austrian State Archives)                                                | agents allowed (public reuse needs consent and source)                            | https://www.oesta.gv.at/siteinfo/impressum-copyright.html : "Die Wiedergabe mit Quellenangabe ist vorbehaltlich anderslautender Bestimmungen gestattet"; "Eine öffentliche Verwendung der Informationen/Services darf nur mit unserer Zustimmung und unter Nennung sowie Ersichtlichmachung der Quelle erfolgen". No rule on automated access found; robots.txt only blocks /401                                                                                             |
| anno.onb.ac.at (ANNO: Austrian National Library newspapers)                          | person only (captcha on document viewer)                                          | https://anno.onb.ac.at/node/11 : "An allen Inhalten, die von der Österreichischen Nationalbibliothek (ÖNB) ins Netz gestellt werden, macht die ÖNB kein eigenes urheberrechtliches Verwertungsrecht geltend." Cite "ANNO/Österreichische Nationalbibliothek"; third-party rights must be cleared. robots.txt is a standard Drupal list (no AI block). The viewer showed "Sicherheitsüberprüfung" (Cloudflare Turnstile)                                                      |
| genteam.at (GenTeam: indexes, many for Vienna, military and regional)                | person only (login; automated reading banned)                                     | https://www.genteam.at/de/datenschutz-deutsch : "Das (automatisierte) Auslesen der Datenbanken ist ausdrücklich untersagt"; "Eine Weiterleitung von Zugangscodes sowie Datensätzen an Dritte ist nicht gestattet". robots.txt is a 404 page                                                                                                                                                                                                                                  |
| familia-austria.at (Familia Austria: overall search, indexes)                        | person only (members/login; automated search banned)                              | https://www.familia-austria.at/index.php/en/terms-of-use : "The systematic downloading of data, among other things, automatically operating search and download programs is not permitted." Data is provided to members and logged-in users; robots.txt only hides Joomla folders                                                                                                                                                                                            |
| wiki.imwalgau.at (Walgau emigration list, 1700-1914)                                 | link only (no terms read)                                                         | no terms page found; /WALGAU_WIKI:Impressum showed only "Haftungsausschluss". robots.txt returned 404 (not found)                                                                                                                                                                                                                                                                                                                                                            |
| public-juling.de/passagierlisten (Bremer Passagierlisten 1920-1939)                  | agents allowed (CC BY 4.0 stated on home page)                                    | https://www.public-juling.de/passagierlisten/ : "Dieses Werk ist lizenziert unter einer Creative Commons Namensnennung 4.0 International Lizenz." No separate terms page found. robots.txt returned 404. Entry domain passagierlisten.de is only a frameset                                                                                                                                                                                                                  |
| familysearch.org (FamilySearch: indexes, scans, wiki)                                | person only (login; robots.txt blocks search and record pages)                    | https://www.familysearch.org/robots.txt : "Disallow: /Search/", "Disallow: /search/all-collections/results/", "Disallow: /ark:/61903/1:". Terms page https://www.familysearch.org/legal/terms showed only "JavaScript is required to use FamilySearch": not read                                                                                                                                                                                                             |
| Ancestry, MyHeritage, Findmypast (paid)                                              | person only (paywall/login; Ancestry and Findmypast robots.txt returned 403)      | not read                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| doew.at (DÖW: Austrian Holocaust victims, resistance, persecution)                   | link only (no reuse terms read)                                                   | https://www.doew.at/erforschen/projekte/datenbankprojekte/namentliche-erfassung-der-oesterreichischen-holocaustopfer describes "Biographische Angaben zu rund 64.000 Opfern der Shoah"; no terms read. robots.txt: "User-agent: *" only                                                                                                                                                                                                                                      |

## Which records

- Church books (Matriken, Kirchenbücher): kept by parishes before 1939; baptisms, marriages, deaths, often from the early 1600s.
- The Oberösterreich page at Matricula (opened) says its Catholic books run "vom Beginn der Aufzeichnungen bis einschließlich des Jahres 1938" and "Ab 1938/39 ging die Personenstandsführung an die Standesämter über."
- Matricula: baptisms locked 100 years; marriages and deaths online to 1938. Tirol terms (PDF): baptisms online to 1918, marriages and deaths to 1938; later church books are not online there.
- Emigration: Walgau (Vorarlberg) list for 1700-1914 with over 3,000 names (page opened); Bremer Passagierlisten 1920-1939 with "738102 Datensätze" (home page opened). Hamburg, US arrival and other lists were not checked.
- Holocaust victims: DÖW describes about 64,000 victims and links a database at /personensuche (link seen, page not opened).
- The FamilySearch wiki lead (fetched once) lists countrywide collections at Ancestry, MyHeritage, FamilySearch, Matricula, Familia Austria, Findmypast, JewishGen and others. It is a lead only; most links were not checked.

## Find place and person

1. Start with the parish or town from family papers, a US record, or an emigration list. For Austria-Hungary before 1918 the place may now lie outside Austria.
2. Matricula inventory (opened, example region): `https://data.matricula-online.eu/de/oesterreich/oberoesterreich/` lists parishes, book types and years. A human must browse it; terms forbid agents.
3. Tirol portal (opened): `https://matriken.tirol.gv.at/`. it may not be copied; open only what your person needs.
4. Lead list (opened): `https://www.familysearch.org/en/wiki/Austria_Online_Genealogy_Records?action=raw` lists records by topic (births, marriages, deaths, emigration, Jewish, military, newspapers).
5. Walgau emigration list (opened): `https://wiki.imwalgau.at/Auswanderung_aus_dem_Walgau`. Example search opened: `https://wiki.imwalgau.at/index.php?search=Mayer&title=Spezial:Suche&fulltext=1` returned 4 wiki pages mentioning Mayer, not structured person records.
6. Bremen passenger lists (opened): `https://www.public-juling.de/passagierlisten/`; search help: `https://www.public-juling.de/passagierlisten/hilfe.html` (wildcards with ?, umlauts searched both ways).
7. Newspapers: ANNO viewer example `https://anno.onb.ac.at/cgi-content/anno?aid=wrz&datum=19000101&seite=1` reached a captcha, so only a person can open it.
8. GenTeam and Familia Austria search forms need a login and were not used for a test search.

## Traps

- The same parish may be indexed under a diocese, not a Bundesland; borders and parish boundaries changed, and place names vary by language and spelling.
- Tirol is not on Matricula images: its terms say only church books held by the Tiroler Landesarchiv are online, to 1918 (baptisms) and 1938 (marriages, deaths).
- Matricula says baptism books stay locked for 100 years in Austria. A missing recent entry may simply be protected, not lost.
- The Walgau wiki is a full-text wiki: a name search finds pages that mention the name, not only emigrants.
- FamilySearch wiki lists are partly old; one collection is marked "Incomplete" (Familia Austria). Check dates and coverage on the site itself.
- Paid sites may offer the same records as free indexes; the lead wiki says some are free at a FamilySearch center.

## What may be copied

- Matricula images: CC BY-NC-ND 2.0, no commercial reuse; "All users are obliged to inform the respective archive, bishopric or diocese" about published work. No automated retrieval.
- Tirol: private or scientific use only; no reproduction, publication or passing on without written consent of the diocese; no commercial use.
- ÖStA: quote source; public reuse only with permission. Its Benutzungsordnung (https://www.oesta.gv.at/ueber-uns/rechtliche-grundlagen/benutzungsordnung.html) requires a free copy of publications based on its sources and asks that personal data be respected.
- ANNO: ÖNB claims no own rights, but third-party rights remain; cite title, issue, page and "ANNO/Österreichische Nationalbibliothek".
- GenTeam: use in publications with source is allowed; no forwarding of data to others. Familia Austria: private use only, no duplication or distribution without permission.
- Bremen: CC BY 4.0, attribution required.
- Never publish anyone who may be alive (https://openancestry.org/records.md).

## Only a person can do

- Browse Matricula and ANNO in a real browser; their terms or captcha stop agents.
- Register or log in for GenTeam, Familia Austria, FamilySearch and the paid sites; accept their terms there.
- Ask a parish or diocese for certificates and restricted records; ask the Tirol diocese for written consent to publish images.

## Not checked

Regional archives other than ÖStA and Tiroler Landesarchiv (for example Vorarlberg, Kärnten, Steiermark, Niederösterreich, Salzburg beyond what Matricula shows); Burgenland's paid matriken.at; Hamburg passenger lists and US arrival lists; JewishGen, Yad Vashem and the DÖW search page; terms of Ancestry, MyHeritage, Findmypast and FamilySearch; whether any site offers a public API.
