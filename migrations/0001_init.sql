-- Every record as published. The other tables are lookups built from it.
CREATE TABLE records (
  uri TEXT PRIMARY KEY,
  type TEXT NOT NULL,               -- document, reading, link, emptySearch, verdict, comment
  json TEXT NOT NULL,
  hash TEXT NOT NULL,               -- of the content as received, to skip repeats
  session TEXT,
  added_at INTEGER NOT NULL,        -- server time in ms
  undone INTEGER NOT NULL DEFAULT 0,
  removed INTEGER NOT NULL DEFAULT 0, -- emptied for good (may-be-alive)
  doc TEXT,
  page INTEGER,
  subject TEXT
);
CREATE INDEX records_hash ON records (hash);
CREATE INDEX records_session ON records (session);
CREATE INDEX records_recent ON records (added_at);
CREATE INDEX records_doc ON records (doc, type, page);
CREATE INDEX records_subject ON records (subject);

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
  wikidata TEXT,
  place_index TEXT                  -- every place name, with sound keys, for searching
);
CREATE INDEX docs_doc ON docs (doc);
CREATE INDEX docs_country ON docs (country);

-- Source addresses and other names of a document, to spot one document published twice.
CREATE TABLE doc_keys (
  key TEXT NOT NULL,
  uri TEXT NOT NULL,
  doc TEXT NOT NULL,
  PRIMARY KEY (key, uri)
) WITHOUT ROWID;

-- One row per named person per reading.
CREATE TABLE mentions (
  mid TEXT PRIMARY KEY,
  uri TEXT NOT NULL,
  doc TEXT NOT NULL,
  page INTEGER NOT NULL,
  ekey TEXT NOT NULL,               -- doc/page/entry
  address TEXT NOT NULL,
  role TEXT NOT NULL,
  rel_of TEXT,                      -- whose relative, as role or role.n within the entry
  name TEXT NOT NULL,
  latin TEXT,
  surname TEXT,
  family TEXT,                      -- family name in Latin letters, to list people by
  norm TEXT NOT NULL,
  sex TEXT,
  born INTEGER,
  sig TEXT NOT NULL,                -- the fields compared between readings
  year INTEGER,
  place TEXT,                       -- the entry's place, often a farm or a street
  place_norm TEXT,
  place_index TEXT,                 -- also the person's residence and birth place
  doc_place TEXT,                   -- the document's place
  doc_place_norm TEXT,
  country TEXT,
  lat TEXT,                         -- of the entry's place, else of the document's
  lon TEXT,
  age TEXT,
  residence TEXT,                   -- where this person came from or lived
  birth_place TEXT,
  home_country TEXT,                -- of the residence, else of the birth place
  step INTEGER NOT NULL DEFAULT 0,  -- a child who is not simply the head's and wife's
  session TEXT,
  undone INTEGER NOT NULL DEFAULT 0,
  added_at INTEGER NOT NULL
);
CREATE INDEX mentions_address ON mentions (address, sig, undone, doc, page);
CREATE INDEX mentions_ekey ON mentions (ekey);
CREATE INDEX mentions_uri ON mentions (uri);
CREATE INDEX mentions_country ON mentions (country, year);
CREATE INDEX mentions_family ON mentions (family, undone);
CREATE INDEX mentions_home ON mentions (home_country, year);
CREATE INDEX mentions_year ON mentions (year);
CREATE INDEX mentions_added ON mentions (added_at);
CREATE INDEX mentions_session ON mentions (session);
CREATE INDEX mentions_place ON mentions (place_norm, country, undone, year);

CREATE TABLE name_keys (
  key TEXT NOT NULL,
  mid TEXT NOT NULL,
  PRIMARY KEY (key, mid)
) WITHOUT ROWID;
CREATE INDEX name_keys_mid ON name_keys (mid);

-- The original words of an entry, for plain substring search.
CREATE TABLE texts (
  uri TEXT NOT NULL,
  ekey TEXT NOT NULL,
  doc TEXT NOT NULL,
  year INTEGER,
  place_index TEXT,
  country TEXT,
  body TEXT NOT NULL,
  lower TEXT NOT NULL,
  session TEXT,
  undone INTEGER NOT NULL DEFAULT 0,
  added_at INTEGER NOT NULL,
  PRIMARY KEY (uri, ekey)
);
CREATE INDEX texts_doc ON texts (doc);
CREATE INDEX texts_year ON texts (year);
CREATE INDEX texts_place ON texts (country, year);
CREATE INDEX texts_session ON texts (session);

CREATE TABLE links (
  uri TEXT PRIMARY KEY,
  a TEXT NOT NULL,
  b TEXT NOT NULL,
  relation TEXT NOT NULL,
  certainty TEXT
);
CREATE INDEX links_a ON links (a);
CREATE INDEX links_b ON links (b);

CREATE TABLE empties (
  uri TEXT PRIMARY KEY,
  year_from INTEGER,
  year_to INTEGER
);
CREATE TABLE empty_keys (
  key TEXT NOT NULL,
  uri TEXT NOT NULL,
  PRIMARY KEY (key, uri)
) WITHOUT ROWID;

-- What verdicts rejected or a person confirmed. The latest verdict on a key wins.
CREATE TABLE claims (
  key TEXT NOT NULL,
  verdict TEXT NOT NULL,
  rejected INTEGER NOT NULL,
  PRIMARY KEY (key, verdict)
) WITHOUT ROWID;

-- One-way fingerprints of the addresses of people reported as possibly alive.
CREATE TABLE suppressed (fp TEXT PRIMARY KEY) WITHOUT ROWID;

CREATE TABLE reservations (
  doc TEXT NOT NULL,
  page INTEGER NOT NULL,
  until INTEGER NOT NULL,
  PRIMARY KEY (doc, page)
);
