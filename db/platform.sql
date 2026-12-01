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

-- ===================== Phase 2: agents and knowledge =====================

-- Voice agents. One school can have many; at most one in-app assistant (Nicky).
CREATE TABLE IF NOT EXISTS platform.agents (
  id                   uuid        PRIMARY KEY,
  school_id            uuid        NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  name                 text        NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  type                 text        NOT NULL CHECK (type IN ('sales', 'service', 'onboarding', 'reminders', 'all_in_one', 'in_app_assistant', 'custom')),
  status               text        NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused')),
  provider             text        NOT NULL DEFAULT 'grok' CHECK (provider IN ('grok', 'openai')),
  fallback_provider    text        NOT NULL DEFAULT 'openai' CHECK (fallback_provider IN ('grok', 'openai', 'none')),
  voice                text        NOT NULL DEFAULT 'eve',
  openai_voice         text        NOT NULL DEFAULT 'marin',
  language             text        NOT NULL DEFAULT 'auto',
  speed                numeric(3,2) NOT NULL DEFAULT 1.00 CHECK (speed BETWEEN 0.75 AND 1.50),
  max_minutes          integer     NOT NULL DEFAULT 20 CHECK (max_minutes BETWEEN 1 AND 120),
  greeting             text        NOT NULL DEFAULT '',
  instructions         text        NOT NULL DEFAULT '',
  working_hours        jsonb,                       -- NULL = use the school's hours
  after_hours_message  text        NOT NULL DEFAULT '',
  tools                jsonb       NOT NULL DEFAULT '{}'::jsonb,
  version              integer     NOT NULL DEFAULT 1,
  created_by           uuid        REFERENCES platform.users (id) ON DELETE SET NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS agents_school_idx ON platform.agents (school_id, lower(name));
CREATE UNIQUE INDEX IF NOT EXISTS agents_one_in_app_idx ON platform.agents (school_id) WHERE type = 'in_app_assistant';

-- Every saved version of an agent, for history and roll back.
CREATE TABLE IF NOT EXISTS platform.agent_versions (
  id          bigserial   PRIMARY KEY,
  agent_id    uuid        NOT NULL REFERENCES platform.agents (id) ON DELETE CASCADE,
  school_id   uuid        NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  version     integer     NOT NULL,
  snapshot    jsonb       NOT NULL,
  note        text        NOT NULL DEFAULT '',
  created_by  uuid        REFERENCES platform.users (id) ON DELETE SET NULL,
  user_email  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (agent_id, version)
);
CREATE INDEX IF NOT EXISTS agent_versions_school_idx ON platform.agent_versions (school_id, agent_id, version DESC);

-- Knowledge guides. school_id NULL = global (platform admins); agent_id NULL = whole school.
CREATE TABLE IF NOT EXISTS platform.kb_documents (
  id          uuid        PRIMARY KEY,
  school_id   uuid        REFERENCES platform.schools (id) ON DELETE CASCADE,
  agent_id    uuid        REFERENCES platform.agents (id) ON DELETE CASCADE,
  folder      text        NOT NULL DEFAULT '',
  name        text        NOT NULL,
  format      text        NOT NULL DEFAULT 'md' CHECK (format IN ('md', 'json', 'txt')),
  title       text        NOT NULL DEFAULT '',
  content     text        NOT NULL DEFAULT '' CHECK (length(content) <= 400000),
  created_by  uuid        REFERENCES platform.users (id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (agent_id IS NULL OR school_id IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS kb_documents_name_idx ON platform.kb_documents
  (coalesce(school_id::text, ''), coalesce(agent_id::text, ''), lower(folder), lower(name));
CREATE INDEX IF NOT EXISTS kb_documents_school_idx ON platform.kb_documents (school_id, agent_id);

-- Pictures, videos and PDFs. Files live on disk (storage_key); served at /kb-files/<id>/<filename>.
CREATE TABLE IF NOT EXISTS platform.kb_media (
  id           uuid        PRIMARY KEY,
  school_id    uuid        REFERENCES platform.schools (id) ON DELETE CASCADE,
  agent_id     uuid        REFERENCES platform.agents (id) ON DELETE CASCADE,
  folder       text        NOT NULL DEFAULT '',
  filename     text        NOT NULL,
  mime         text        NOT NULL,
  size         bigint      NOT NULL,
  storage_key  text        NOT NULL,
  created_by   uuid        REFERENCES platform.users (id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CHECK (agent_id IS NULL OR school_id IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS kb_media_school_idx ON platform.kb_media (school_id, agent_id);
