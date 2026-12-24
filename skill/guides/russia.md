# Ancestors from Russia

Checked 2026-12-24. Lines marked (bg) are background knowledge, not checked.

## First ask

Village and its parish church, governorate (губерния) or Cossack region (область), district (уезд or отдел), religion, estate (peasant, Cossack, townsman, clergy), years. "Russia" on a foreign record can mean Ukraine, Poland, Belarus, Lithuania and more: find the place before you pick a country.

## Which records

- Parish registers (метрические книги): births, marriages, deaths, kept by the church until about 1918. Each year has three parts, each with its own numbering (bg).
- After 1918: civil registry books (ЗАГС). They stay at the registry office for 100 years from the entry, then go to a state archive: https://www.consultant.ru/document/cons_doc_LAW_16758/7bffa90c9f7761365b38aa5eb603a386d4c6c4c5/ (art. 77). Some archives hold sets from 1919-1928.
- Before 1858: poll tax lists (ревизские сказки). Also confession lists (исповедные ведомости), which show whole households, and the 1897 census, of which few household forms survive (bg).
- Often two copies existed: one in the parish, one at the diocese (консистория). A second copy can settle a damaged page (bg).
- Dioceses and districts moved. The archive's inventory (опись) often says in its preface who kept the books when.

## Reading a register

- Births and deaths count males and females separately, so one page can hold two entries no. 19. Use `m19` and `f19` as entry IDs.
- An entry runs over two pages: child and parents, or the deceased, on the left; godparents, witnesses or cause of death on the right. They are separate images. Match them by height and order.
- Two date columns: birth and baptism, or death and burial. Don't swap them.
- Age "3 мц" means 3 months, "нед." weeks, "дн." days. A bare number is years.
- The father of a dead child is in the genitive: "Ивана Петрова сынъ Павелъ" is Павел, son of Иван Петров. Keep the written form in `asWritten`.
- "умершій" before the father's name means he had already died.
- "Восприемники" are godparents, "поручители" are marriage witnesses. Neither proves kinship.
- Blue or violet notes with numbers and later dates record certificates issued in Soviet times. Leave the numbers out.

## Names and dates

- Patronymic is not a surname: "Иванъ Петровъ Сидоровъ" is Иван, son of Пётр, surname Сидоров. If there are only two words, the second may be either. Mothers are often written without a surname.
- Search old and new spelling: ъ at the end, і/и, ѣ/е, ѳ/ф. Church forms differ from everyday ones: Іоаннъ = Иван, Георгій = Егор, Юрий, Ксенія = Аксинья, Евдокія = Авдотья.
- The same family can be written with different surname endings, such as -ь, -евъ, -енко. Record each as written and link them with other facts.
- Julian dates until 31 January 1918. Add 12 days before 1 March 1900 (Julian), 13 after. Put the Gregorian date in `iso` and the page's date in `asWritten`. Later civil records may repeat an old birth date without converting it.

## Naming a book

- Archive, fond, opis, delo: `Ф.801 Оп.28 Д.5`. Copy the fond exactly, with its prefix or suffix (`Р-1965`, `801-о.а.ф.`).
- One delo can hold several years, while files shared online are often split by year. Two files can be one book: look up the delo in the inventory before you name it.
- "МК" in file names is sometimes typed in Latin letters. Search both.

## Sites

| Site                                                             | Mark                                | Terms page, what it says                                                                                                                                       |
| ---------------------------------------------------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| commons.wikimedia.org (some registers, uneven)                   | agents allowed (API)                | https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use : no abusive automation. Each file has its own licence                                               |
| ru.openlist.wiki (victims of Soviet repression)                  | agents allowed, few pages at a time | https://ru.openlist.wiki/Открытый_список:Авторские_права : article text CC BY-SA 3.0. No robots.txt; automation not mentioned                                  |
| kubgosarhiv.ru (Krasnodar archive, inventories as PDF)           | agents allowed, inventories only    | https://kubgosarhiv.ru/metrik/ : lists church books to order in the reading room. No reuse terms found                                                         |
| yandex.ru/archive (search in handwriting, scans)                 | person only                         | https://yandex.ru/legal/archive/ : personal, non-commercial use; copying or publishing anything from it needs written permission. robots.txt blocks its search |
| familio.org (indexes, places and parishes)                       | person only                         | https://familio.org/terms : 5.3.7 forbids automated scripts                                                                                                    |
| forum.vgd.ru (largest genealogy forum)                           | person only                         | https://docs.vgd.ru/agreement : 5.3.8 forbids automated scripts                                                                                                |
| cgamos.ru (Moscow archive)                                       | person only                         | refused a script (403), terms not read                                                                                                                         |
| pamyat-naroda.ru (Second World War)                              | person only                         | refused a script (401), terms not read                                                                                                                         |
| obd-memorial.ru (war dead and missing)                           | link only                           | https://obd-memorial.ru/html/legal-info.htm : says nothing on automation or reuse that we could find                                                           |
| familysearch.org (Tver, Kazan, Tatarstan and other church books) | link only                           | https://www.familysearch.org/en/legal/terms : forbids passing its content on                                                                                   |

## How to search

- Krasnodar inventories: open https://kubgosarhiv.ru/metrik/ and follow the PDF of the fond and opis. The page is in Windows-1251, but the file addresses need UTF-8. A wrong address answers 200 with a web page, so check that the file starts with `%PDF`.
- Open List: `https://ru.openlist.wiki/index.php?search=<surname>`. Many people there died after 1920: check the living-person rules.
- Commons: `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=intitle:"Метрическая книга" intitle:губерния&srnamespace=6&format=json`. It found 28 files, some of them from Ukraine. "Too busy" is not "nothing found": try later.
- Everywhere: try the surname stem with several endings, then the village, then the parish.
- Many registers are on shared disks and local history sites. Don't list those as sites. Find the official number, and follow "Saving sources" in https://openancestry.org/agent.md.
- Yandex Disk (`yadi.sk/i/`, `/d/`): robots.txt asks programs to stay out, and the page is only a viewer. Give the person the link and let them download the file.

## What may be copied

- Names, dates and places read from a scan can be recorded with its address, under https://openancestry.org/records.md.
- We found no general permission to republish scans from Russian state archives. Rules differ by archive: ask the archive, and whoever made the photos.
- Don't copy databases or machine transcriptions from Yandex, Familio, FamilySearch or the war databases.

## Only a person can

Sign in to Yandex, Familio, VGD or FamilySearch; order a book in a reading room; write to an archive; ask a registry office for a record less than 100 years old, usually as a proven relative (bg).

## Not checked

St Petersburg archives (spbarchives.ru), Rosarchiv (rusarchives.ru) and First World War (gwar.mil.ru) sites, which didn't answer; whether they open only from some countries; prices; Catholic, Lutheran, Jewish, Muslim and Old Believer books; most regional archives; ria1914.info.
