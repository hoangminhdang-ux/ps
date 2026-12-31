-- PlatformS · D1 schema (test) · based on the Tech Doc entities
-- Rule of thumb: real columns for what we filter/sort/join on; `data` JSON for the rest.

PRAGMA foreign_keys = ON;

-- ── Identity ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS accounts (
  id          TEXT PRIMARY KEY,
  email       TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name        TEXT NOT NULL DEFAULT '',
  phone       TEXT NOT NULL DEFAULT '',
  avatar      TEXT NOT NULL DEFAULT '',          -- R2 key
  role        TEXT NOT NULL DEFAULT 'user',      -- user | manager | admin
  lang        TEXT NOT NULL DEFAULT 'vi',        -- vi | en | ko
  status      TEXT NOT NULL DEFAULT 'active',    -- active | deleted
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS otp_codes (
  email       TEXT NOT NULL COLLATE NOCASE,
  code_hash   TEXT NOT NULL,
  expires_at  INTEGER NOT NULL,                  -- unix seconds
  attempts    INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS otp_email ON otp_codes(email);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,
  account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires_at  INTEGER NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_acct ON sessions(account_id);

CREATE TABLE IF NOT EXISTS companies (
  id          TEXT PRIMARY KEY,
  type        TEXT NOT NULL DEFAULT 'agency',    -- agency | developer | business
  name        TEXT NOT NULL,
  legal_name  TEXT NOT NULL DEFAULT '',
  tax_code    TEXT UNIQUE,
  logo        TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'verified',  -- verified | suspended
  data        TEXT NOT NULL DEFAULT '{}',        -- address, city, wards, phone, email, website, description
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agent_profiles (        -- 0–1 per account
  account_id  TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  company_id  TEXT NOT NULL REFERENCES companies(id),
  cert_no     TEXT NOT NULL,
  cert_photos TEXT NOT NULL DEFAULT '[]',
  status      TEXT NOT NULL DEFAULT 'pending',   -- pending | verified | rejected
  data        TEXT NOT NULL DEFAULT '{}',        -- city, wards[], langs[], bio
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ── Location ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cities (
  id TEXT PRIMARY KEY, name TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS wards (
  id TEXT PRIMARY KEY, city_id TEXT NOT NULL REFERENCES cities(id), name TEXT NOT NULL
);

-- ── Property ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (            -- reference list (Vinhomes Central Park, …)
  id TEXT PRIMARY KEY, name TEXT NOT NULL, developer_id TEXT REFERENCES companies(id),
  city_id TEXT, ward_id TEXT, data TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS properties (
  id           TEXT PRIMARY KEY,
  parent_id    TEXT REFERENCES properties(id) ON DELETE CASCADE,  -- set on a unit / room
  kind         TEXT NOT NULL,                    -- Apartment, House, Villa, Building, Office, Room…
  name         TEXT NOT NULL DEFAULT '',
  project_id   TEXT REFERENCES projects(id),
  city_id      TEXT,
  ward_id      TEXT,
  address      TEXT NOT NULL DEFAULT '',
  lat          REAL, lng REAL,
  status       TEXT NOT NULL DEFAULT 'available',-- available | rented | sold | pending
  created_by   TEXT NOT NULL REFERENCES accounts(id),
  data         TEXT NOT NULL DEFAULT '{}',       -- facts: area, beds, baths, facing, floors, aptNo, tower, facilities, fees[], photos[]
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS props_parent ON properties(parent_id);
CREATE INDEX IF NOT EXISTS props_ward   ON properties(ward_id);

CREATE TABLE IF NOT EXISTS property_claims (     -- the Owner / Agent "mask"
  id           TEXT PRIMARY KEY,
  property_id  TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  account_id   TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  mask         TEXT NOT NULL,                    -- owner | agent
  owner_type   TEXT,                             -- individual | company (owner mask only)
  owner_company_id TEXT REFERENCES companies(id),
  proof        TEXT NOT NULL DEFAULT '[]',       -- R2 keys (owner mask)
  status       TEXT NOT NULL DEFAULT 'pending',  -- pending | approved | rejected
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (property_id, account_id)               -- one mask per property per account
);
CREATE INDEX IF NOT EXISTS claims_acct ON property_claims(account_id);

CREATE TABLE IF NOT EXISTS saved (               -- user × property
  account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (account_id, property_id)
);

-- ── Listing ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS listings (
  id           TEXT PRIMARY KEY,
  property_id  TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  claim_id     TEXT NOT NULL REFERENCES property_claims(id),
  lister_id    TEXT NOT NULL REFERENCES accounts(id),
  market       TEXT NOT NULL,                    -- rent | sale (unit: rent only; parent: sale only)
  state        TEXT NOT NULL DEFAULT 'active',   -- scheduled | active | expired | ended | deleted
  title        TEXT NOT NULL,
  intro        TEXT NOT NULL DEFAULT '',
  price        INTEGER NOT NULL DEFAULT 0,       -- VND
  starts_at    TEXT NOT NULL DEFAULT (datetime('now')),
  ends_at      TEXT NOT NULL,
  data         TEXT NOT NULL DEFAULT '{}',       -- photos[], terms{}, facility overrides
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS lst_prop  ON listings(property_id);
CREATE INDEX IF NOT EXISTS lst_live  ON listings(state, market);
CREATE INDEX IF NOT EXISTS lst_lister ON listings(lister_id, state);

-- ── Requests ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tours (               -- many users may book the same slot
  id          TEXT PRIMARY KEY,
  listing_id  TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL REFERENCES accounts(id),
  host_id     TEXT NOT NULL REFERENCES accounts(id),
  at          TEXT NOT NULL,                     -- date + time
  status      TEXT NOT NULL DEFAULT 'submitted', -- submitted | booked | done | cancelled | declined
  note        TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS tours_host ON tours(host_id, at);
CREATE INDEX IF NOT EXISTS tours_user ON tours(user_id);

CREATE TABLE IF NOT EXISTS offers (              -- price only
  id          TEXT PRIMARY KEY,
  listing_id  TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL REFERENCES accounts(id),
  host_id     TEXT NOT NULL REFERENCES accounts(id),
  price       INTEGER NOT NULL,
  status      TEXT NOT NULL DEFAULT 'open',      -- open | accepted | declined | cancelled | expired
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS offers_host ON offers(host_id, status);
CREATE INDEX IF NOT EXISTS offers_user ON offers(user_id);

-- ── Asks ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS asks (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES accounts(id),
  body        TEXT NOT NULL,
  data        TEXT NOT NULL DEFAULT '{}',        -- market, budget, city, wards[], kind
  status      TEXT NOT NULL DEFAULT 'open',
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS ask_replies (
  id          TEXT PRIMARY KEY,
  ask_id      TEXT NOT NULL REFERENCES asks(id) ON DELETE CASCADE,
  account_id  TEXT NOT NULL REFERENCES accounts(id),
  body        TEXT NOT NULL,
  listing_id  TEXT REFERENCES listings(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ── Messaging ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS threads (             -- 1 per request or ask conversation
  id           TEXT PRIMARY KEY,
  property_id  TEXT REFERENCES properties(id),
  listing_id   TEXT REFERENCES listings(id),
  ref_type     TEXT,                             -- tour | offer | ask | listing
  ref_id       TEXT,
  user_id      TEXT NOT NULL REFERENCES accounts(id),
  host_id      TEXT NOT NULL REFERENCES accounts(id),
  last_at      TEXT NOT NULL DEFAULT (datetime('now')),
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS th_user ON threads(user_id, last_at);
CREATE INDEX IF NOT EXISTS th_host ON threads(host_id, last_at);

CREATE TABLE IF NOT EXISTS messages (
  id          TEXT PRIMARY KEY,
  thread_id   TEXT NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
  sender_id   TEXT NOT NULL REFERENCES accounts(id),
  body        TEXT NOT NULL DEFAULT '',
  data        TEXT NOT NULL DEFAULT '{}',        -- card: tour/offer, photos
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS msg_thread ON messages(thread_id, created_at);

CREATE TABLE IF NOT EXISTS thread_reads (
  thread_id TEXT NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  read_at TEXT NOT NULL, PRIMARY KEY (thread_id, account_id)
);

CREATE TABLE IF NOT EXISTS notifications (       -- System inbox
  id          TEXT PRIMARY KEY,
  account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,
  title       TEXT NOT NULL,
  body        TEXT NOT NULL DEFAULT '',
  data        TEXT NOT NULL DEFAULT '{}',
  read_at     TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS notif_acct ON notifications(account_id, created_at);

-- ── Billing ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, price INTEGER NOT NULL,
  slots INTEGER NOT NULL, days INTEGER NOT NULL, trial_months INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS subscriptions (       -- 1 per account
  account_id  TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  plan_id     TEXT NOT NULL REFERENCES plans(id),
  started_at  TEXT NOT NULL DEFAULT (datetime('now')),
  renews_at   TEXT
);
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id),
  plan_id TEXT NOT NULL, amount INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ── Seed: plans (Trial 30 · Basic 30 · Pro 60 · Max 90) ──
INSERT OR IGNORE INTO plans VALUES
 ('trial','Trial',0,20,30,6),
 ('basic','Basic',100000,40,30,0),
 ('pro','Pro',200000,60,60,0),
 ('max','Max',400000,80,90,0);
