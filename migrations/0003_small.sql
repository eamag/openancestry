-- Smaller tables with fewer rows to read per search. People and their name keys are rebuilt by
-- loading the records again (bun run load); nothing here is a source.
DROP TABLE name_keys;
DROP TABLE mentions;
DROP TABLE texts;
DROP TABLE docs;

-- `id` grows with every record. Entries and people are numbered inside it: id * 65536 + position.
CREATE TABLE records_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uri TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL,               -- document, reading, link, emptySearch, verdict, comment
  json TEXT NOT NULL,
  hash TEXT NOT NULL,               -- of the content as received, to skip repeats
  session TEXT,
  added_at INTEGER NOT NULL,        -- server time in ms
  undone INTEGER NOT NULL DEFAULT 0,
  removed INTEGER NOT NULL DEFAULT 0, -- emptied for good (may-be-alive)
  doc TEXT,
  page INTEGER,
  subject TEXT,
  author TEXT,                      -- a DID, or nothing for the project's own imports
  reader_kind TEXT,                 -- of a reading: person, model or index
  reader TEXT
);
INSERT INTO records_new (uri, type, json, hash, session, added_at, undone, removed, doc, page, subject, author, reader_kind, reader)
  SELECT uri, type, json, hash, session, added_at, undone, removed, doc, page, subject, author,
    json_extract(json, '$.reader.kind'), json_extract(json, '$.reader.name') FROM records ORDER BY rowid;
DROP TABLE records;
ALTER TABLE records_new RENAME TO records;
CREATE INDEX records_hash ON records (hash);
CREATE INDEX records_session ON records (session);
CREATE INDEX records_recent ON records (added_at);
CREATE INDEX records_doc ON records (doc, type, page);
CREATE INDEX records_subject ON records (subject) WHERE subject IS NOT NULL;

CREATE TABLE docs (
  uri TEXT PRIMARY KEY,
  doc TEXT NOT NULL,
  pages INTEGER,
  year_from INTEGER,
  year_to INTEGER,
  -- The first place of the document: what people call where its entries come from.
  place TEXT,
  place_norm TEXT,
  country TEXT,
  lat TEXT,
  lon TEXT,
  wikidata TEXT
);
CREATE INDEX docs_doc ON docs (doc);
CREATE INDEX docs_country ON docs (country);

-- Every place as written, once. `pid` is a hash of the other columns.
CREATE TABLE places (
  pid INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  norm TEXT NOT NULL,
  country TEXT,
  lat TEXT,
  lon TEXT
);
CREATE INDEX places_norm ON places (norm);
CREATE INDEX places_country ON places (country);
-- How each word of a place name sounds, hashed.
CREATE TABLE place_keys (key INTEGER NOT NULL, pid INTEGER NOT NULL, PRIMARY KEY (key, pid)) WITHOUT ROWID;
-- All places of a document, and the first place of the first record about it.
CREATE TABLE doc_places (pid INTEGER NOT NULL, doc TEXT NOT NULL, PRIMARY KEY (pid, doc)) WITHOUT ROWID;
CREATE TABLE doc_main (doc TEXT PRIMARY KEY, pid INTEGER NOT NULL) WITHOUT ROWID;

-- One row per entry per reading. Its people are eid, eid + 1, ... eid + n - 1.
CREATE TABLE entries (
  eid INTEGER PRIMARY KEY,
  n INTEGER NOT NULL,               -- named people
  k INTEGER NOT NULL,               -- hash of doc/page/entry
  entry TEXT NOT NULL,
  year INTEGER,
  pid INTEGER                       -- the entry's own place, often a farm or a street
);
CREATE INDEX entries_k ON entries (k);
CREATE INDEX entries_year ON entries (year);
CREATE INDEX entries_place ON entries (pid) WHERE pid IS NOT NULL;

-- One row per named person per reading.
CREATE TABLE people (
  mid INTEGER PRIMARY KEY,
  pos INTEGER NOT NULL,             -- mid - pos is the entry
  role TEXT NOT NULL,
  n INTEGER,                        -- the second son is son.2
  rel_of TEXT,                      -- whose relative, as role or role.n within the entry
  name TEXT NOT NULL,
  latin TEXT,
  surname TEXT,
  family TEXT,                      -- family name in Latin letters; empty here if it is just the surname in small letters
  norm TEXT,                        -- the cleaned name; empty here if it is just the name in small letters
  sex TEXT,
  born INTEGER,
  age TEXT,
  residence INTEGER,                -- places.pid: where this person came from or lived
  birth INTEGER,                    -- places.pid
  step INTEGER                      -- 1 for a child who is not simply the head's and wife's
);
CREATE INDEX people_residence ON people (residence) WHERE residence IS NOT NULL;
CREATE INDEX people_birth ON people (birth) WHERE birth IS NOT NULL;

-- Hashed sounds of names, given-name groups, surname and given name together, and family names.
-- Someone who came from another country than the record is listed under both.
CREATE TABLE name_keys (
  key INTEGER NOT NULL,
  country TEXT NOT NULL,            -- '' if not known
  year INTEGER NOT NULL,            -- 0 if not known
  mid INTEGER NOT NULL,
  PRIMARY KEY (key, country, year, mid)
) WITHOUT ROWID;

-- Family names per country, and under '' for all countries, to page through.
CREATE TABLE families (country TEXT NOT NULL, family TEXT NOT NULL, PRIMARY KEY (country, family)) WITHOUT ROWID;

-- The original words of an entry, for plain substring search.
CREATE TABLE texts (
  uri TEXT NOT NULL,
  ekey TEXT NOT NULL,
  doc TEXT NOT NULL,
  year INTEGER,
  pid INTEGER,
  country TEXT,
  body TEXT NOT NULL,
  lower TEXT NOT NULL,
  session TEXT,
  undone INTEGER NOT NULL DEFAULT 0,
  added_at INTEGER NOT NULL,
  PRIMARY KEY (uri, ekey)
) WITHOUT ROWID;
CREATE INDEX texts_doc ON texts (doc);
CREATE INDEX texts_year ON texts (year);
CREATE INDEX texts_place ON texts (country, year);
CREATE INDEX texts_session ON texts (session);

-- Answers that need the whole database, kept for a while, in parts under D1's row limit.
-- The names 'changed' and 'removed' hold only a time.
CREATE TABLE snapshots (
  name TEXT NOT NULL,
  part INTEGER NOT NULL,
  at INTEGER NOT NULL,
  took INTEGER NOT NULL DEFAULT 0,
  json TEXT NOT NULL,
  PRIMARY KEY (name, part)
) WITHOUT ROWID;

CREATE VIEW mentions AS
SELECT p.mid, e.eid, r.uri, r.doc, r.page,
  r.doc || '/' || r.page || '/' || e.entry AS ekey,
  r.doc || '/' || r.page || '/' || e.entry || '/' || p.role || IIF(p.n >= 2, '.' || p.n, '') AS address,
  p.role, p.rel_of, p.name, p.latin, p.surname,
  NULLIF(COALESCE(p.family, lower(p.surname)), '') AS family,
  COALESCE(p.norm, lower(p.name)) AS norm,
  p.sex, p.born, e.year,
  COALESCE(pl.name, mp.name) AS place, COALESCE(pl.norm, mp.norm) AS place_norm,
  mp.name AS doc_place, mp.norm AS doc_place_norm,
  COALESCE(pl.country, mp.country) AS country,
  p.age, rp.name AS residence, bp.name AS birth_place, COALESCE(rp.country, bp.country) AS home_country,
  COALESCE(p.step, 0) AS step, r.session, r.undone, r.added_at, r.reader_kind, r.reader
FROM people p
CROSS JOIN entries e ON e.eid = p.mid - p.pos
CROSS JOIN records r ON r.id = p.mid >> 16
LEFT JOIN places pl ON pl.pid = e.pid
LEFT JOIN doc_main dm ON dm.doc = r.doc
LEFT JOIN places mp ON mp.pid = dm.pid
LEFT JOIN places rp ON rp.pid = p.residence
LEFT JOIN places bp ON bp.pid = p.birth;
