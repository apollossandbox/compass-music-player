-- Compass token ledger (Cloudflare D1). Only the server writes here.
-- A token is permanent proof that someone owns a copy of an album. The audio can be copied; the token can't.

CREATE TABLE IF NOT EXISTS releases (
  id TEXT PRIMARY KEY,            -- e.g. 'sxteen-ways-movie'
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  free INTEGER NOT NULL DEFAULT 0, -- 1: anyone signed in can claim it
  size INTEGER,                    -- limited edition: how many tokens can exist (NULL = unlimited)
  minted INTEGER NOT NULL DEFAULT 0,
  files TEXT NOT NULL DEFAULT '[]', -- JSON list of song file names under releases/<id>/ in R2
  cover TEXT,                      -- cover file name in the same folder
  price INTEGER NOT NULL DEFAULT 0, -- US cents
  listed INTEGER NOT NULL DEFAULT 0, -- 1: shown in the Store
  description TEXT,
  created INTEGER NOT NULL,
  updated INTEGER,
  cdkit TEXT                       -- JSON: the CD design's baked panels (see migrations-006)
);

CREATE TABLE IF NOT EXISTS tokens (
  id TEXT PRIMARY KEY,
  release TEXT NOT NULL REFERENCES releases(id),
  owner TEXT NOT NULL,             -- Firebase user id
  no INTEGER,                      -- copy number for limited editions
  origin TEXT NOT NULL,            -- 'free', 'card', 'purchase', 'publish'
  minted INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS tokens_owner_release ON tokens(owner, release);
CREATE INDEX IF NOT EXISTS tokens_release ON tokens(release);

-- append-only history of every token (mint, transfer, loan, return)
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL,
  kind TEXT NOT NULL,
  from_uid TEXT,
  to_uid TEXT,
  at INTEGER NOT NULL,
  detail TEXT
);

-- QR card and wholesale codes. Only a hash is stored; each works once.
CREATE TABLE IF NOT EXISTS codes (
  hash TEXT PRIMARY KEY,
  release TEXT NOT NULL REFERENCES releases(id),
  batch TEXT,
  used_by TEXT,
  used_at INTEGER,
  created INTEGER NOT NULL
);

-- site-wide settings, e.g. the Store front (featured release and banner text)
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

-- cloud library accounts: storage used, trial start, plan
CREATE TABLE IF NOT EXISTS cloud_users (uid TEXT PRIMARY KEY, bytes INTEGER NOT NULL DEFAULT 0, trial_start INTEGER NOT NULL, plan TEXT NOT NULL DEFAULT 'trial', limit_bytes INTEGER, library_at INTEGER, plan_until INTEGER, plan_note TEXT);

CREATE TABLE IF NOT EXISTS client_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT, at INTEGER NOT NULL, app TEXT, what TEXT, detail TEXT);

-- 008
ALTER TABLE releases ADD COLUMN artist_user TEXT;
ALTER TABLE releases ADD COLUMN theme TEXT;

-- 010 link sharing: a song or a project gets a link (/s/<id>) that plays in any browser. items: JSON [{id, title, key, dur, w?, ext?}], each key a file in the owner's cloud.
CREATE TABLE IF NOT EXISTS shares (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  kind TEXT NOT NULL,
  ref TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  artist TEXT NOT NULL DEFAULT '',
  cover_key TEXT,
  items TEXT NOT NULL DEFAULT '[]',
  allow_download INTEGER NOT NULL DEFAULT 0,
  require_account INTEGER NOT NULL DEFAULT 0,
  disabled INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  plays INTEGER NOT NULL DEFAULT 0,
  skin TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS shares_owner_ref ON shares(uid, kind, ref);
