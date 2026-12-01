-- Platform tables (multi-school voice agent platform), schema "platform".
-- Safe to run again: only adds what is missing, never deletes.
--
-- Tenancy: every table except platform.users (super admins have no school)
-- carries school_id, and every query filters on it (src/platform/store.js).
-- Nicky's own tables (schema "nicky") already carry the CRM's school id as
-- text; it maps to platform.schools.crm_school_id.
-- Secrets never live here: only Azure Key Vault reference names.

CREATE SCHEMA IF NOT EXISTS platform;

CREATE TABLE IF NOT EXISTS platform.schools (
  id             uuid        PRIMARY KEY,
  name           text        NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  crm_school_id  text        UNIQUE,
  status         text        NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused')),
  timezone       text        NOT NULL DEFAULT 'America/New_York',
  working_hours  jsonb       NOT NULL DEFAULT '{}'::jsonb,
  features       jsonb       NOT NULL DEFAULT '{}'::jsonb,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS schools_name_idx ON platform.schools (lower(name));

-- People who log in. school_id is NULL only for super admins.
CREATE TABLE IF NOT EXISTS platform.users (
  id             uuid        PRIMARY KEY,
  school_id      uuid        REFERENCES platform.schools (id) ON DELETE CASCADE,
  email          text        NOT NULL,
  name           text        NOT NULL DEFAULT '',
  role           text        NOT NULL CHECK (role IN ('super_admin', 'school_admin', 'school_staff')),
  status         text        NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'active', 'disabled')),
  password_hash  text,
  sso_issuer     text,
  sso_subject    text,
  last_login_at  timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  CHECK ((role = 'super_admin') = (school_id IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON platform.users (lower(email));
CREATE UNIQUE INDEX IF NOT EXISTS users_sso_idx   ON platform.users (sso_issuer, sso_subject) WHERE sso_subject IS NOT NULL;
CREATE INDEX IF NOT EXISTS users_school_idx       ON platform.users (school_id);

-- Login sessions. Only a hash of the cookie value is stored.
-- acting_school_id: the school a super admin is viewing as (impersonation).
CREATE TABLE IF NOT EXISTS platform.sessions (
  id_hash           text        PRIMARY KEY,
  user_id           uuid        NOT NULL REFERENCES platform.users (id) ON DELETE CASCADE,
  school_id         uuid        REFERENCES platform.schools (id) ON DELETE CASCADE,
  acting_school_id  uuid        REFERENCES platform.schools (id) ON DELETE SET NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  expires_at        timestamptz NOT NULL,
  ip                text
);
CREATE INDEX IF NOT EXISTS sessions_user_idx    ON platform.sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_idx ON platform.sessions (expires_at);

-- Password reset and invite links. Only a hash of the token is stored.
CREATE TABLE IF NOT EXISTS platform.password_tokens (
  token_hash  text        PRIMARY KEY,
  user_id     uuid        NOT NULL REFERENCES platform.users (id) ON DELETE CASCADE,
  school_id   uuid        REFERENCES platform.schools (id) ON DELETE CASCADE,
  purpose     text        NOT NULL CHECK (purpose IN ('reset', 'invite')),
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz
);

-- Who changed what. school_id is NULL for platform-wide changes.
CREATE TABLE IF NOT EXISTS platform.audit_log (
  id           bigserial   PRIMARY KEY,
  school_id    uuid        REFERENCES platform.schools (id) ON DELETE SET NULL,
  user_id      uuid        REFERENCES platform.users (id) ON DELETE SET NULL,
  user_email   text,
  action       text        NOT NULL,
  target_type  text,
  target_id    text,
  before       jsonb,
  after        jsonb,
  ip           text,
  at           timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_school_idx ON platform.audit_log (school_id, at DESC);
CREATE INDEX IF NOT EXISTS audit_at_idx     ON platform.audit_log (at DESC);
