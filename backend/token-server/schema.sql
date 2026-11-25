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

-- 009: profiles, follows, blocks, reserved handles
CREATE TABLE IF NOT EXISTS profiles (
  uid TEXT PRIMARY KEY,                    -- Firebase user id
  handle TEXT COLLATE NOCASE UNIQUE,       -- @name, stored lowercase, NULL until claimed
  name TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',        -- https only
  birth TEXT,                              -- YYYY-MM-DD
  birth_vis TEXT NOT NULL DEFAULT 'me',    -- public, followers, me
  avatar TEXT,                             -- R2 key pub/avatars/<uid>/<random>.webp
  banner TEXT,                             -- R2 key pub/banners/<uid>/<random>.webp
  joined INTEGER NOT NULL,                 -- first sign-in (ms)
  private INTEGER NOT NULL DEFAULT 0,      -- 1: new followers need approval, content hidden from non-followers
  verified INTEGER NOT NULL DEFAULT 0,     -- verified artist seal, set from /admin
  roles TEXT NOT NULL DEFAULT '',          -- comma list: listener, artist, producer, manager
  artist TEXT NOT NULL DEFAULT '',         -- artist name
  skin TEXT,                               -- crystal, dk, classic
  tone TEXT,                               -- light, dark
  show_collection INTEGER NOT NULL DEFAULT 1, -- 1: anyone who can see the profile sees the albums owned; 0: the count only
  updated INTEGER
);
CREATE TABLE IF NOT EXISTS follows (
  follower TEXT NOT NULL,
  followee TEXT NOT NULL,
  at INTEGER NOT NULL,
  state TEXT NOT NULL DEFAULT 'ok',        -- ok, pending (a request to a private profile)
  PRIMARY KEY (follower, followee)
);
CREATE INDEX IF NOT EXISTS follows_followee ON follows(followee, state, at);
CREATE INDEX IF NOT EXISTS follows_follower ON follows(follower, state, at);
CREATE TABLE IF NOT EXISTS blocks (
  uid TEXT NOT NULL,                       -- who blocked
  blocked TEXT NOT NULL,                   -- who is blocked
  at INTEGER NOT NULL,
  PRIMARY KEY (uid, blocked)
);
CREATE INDEX IF NOT EXISTS blocks_blocked ON blocks(blocked);
CREATE TABLE IF NOT EXISTS reserved_handles (handle TEXT PRIMARY KEY COLLATE NOCASE);
INSERT OR IGNORE INTO reserved_handles (handle) VALUES ('compass'), ('admin'), ('support'), ('help'), ('official'), ('store'), ('marketplace'), ('sxteenways');
