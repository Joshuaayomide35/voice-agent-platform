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

-- ============================================================
-- Phase 3: phone calls, transfers and outbound campaigns.
-- Every row carries school_id. Carrier secrets are NOT stored here:
-- credential_ref is the Key Vault / environment name prefix
-- (e.g. TWILIO -> TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN).
-- ============================================================

-- Phone settings on agents (versioned with the rest of the agent).
ALTER TABLE platform.agents ADD COLUMN IF NOT EXISTS transfer_number    text  NOT NULL DEFAULT '';
ALTER TABLE platform.agents ADD COLUMN IF NOT EXISTS transfer_agent_ids jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE platform.agents ADD COLUMN IF NOT EXISTS webhooks           jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE platform.agents ADD COLUMN IF NOT EXISTS voicemail_message  text  NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS platform.phone_numbers (
  id              uuid        PRIMARY KEY,
  school_id       uuid        NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  e164            text        NOT NULL CHECK (e164 ~ '^\+[1-9][0-9]{6,14}$'),
  label           text        NOT NULL DEFAULT '',
  carrier         text        NOT NULL DEFAULT 'twilio' CHECK (carrier IN ('twilio')),
  carrier_sid     text,
  credential_ref  text        NOT NULL DEFAULT 'TWILIO' CHECK (credential_ref ~ '^[A-Z][A-Z0-9_]{0,40}$'),
  audio_path      text        NOT NULL DEFAULT 'relay' CHECK (audio_path IN ('relay', 'sip_openai')),
  agent_id        uuid        REFERENCES platform.agents (id) ON DELETE SET NULL,
  status          text        NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
-- One number belongs to one school.
CREATE UNIQUE INDEX IF NOT EXISTS phone_numbers_e164_idx ON platform.phone_numbers (e164);
CREATE INDEX IF NOT EXISTS phone_numbers_school_idx ON platform.phone_numbers (school_id);

CREATE TABLE IF NOT EXISTS platform.campaigns (
  id               uuid        PRIMARY KEY,
  school_id        uuid        NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  name             text        NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  agent_id         uuid        REFERENCES platform.agents (id) ON DELETE SET NULL,
  phone_number_id  uuid        REFERENCES platform.phone_numbers (id) ON DELETE SET NULL,
  status           text        NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'completed')),
  schedule         jsonb       NOT NULL DEFAULT '{}'::jsonb,   -- { start_date, end_date, days: ["mon",...], window_start: "09:00", window_end: "18:00" }
  quiet_hours      jsonb       NOT NULL DEFAULT '{}'::jsonb,   -- { start: "20:00", end: "09:00" } (may wrap midnight)
  max_attempts     integer     NOT NULL DEFAULT 3 CHECK (max_attempts BETWEEN 1 AND 10),
  retry_minutes    integer     NOT NULL DEFAULT 60 CHECK (retry_minutes BETWEEN 5 AND 10080),
  retry_on         jsonb       NOT NULL DEFAULT '["no_answer","busy","failed","voicemail"]'::jsonb,
  voicemail_action text        NOT NULL DEFAULT 'hangup' CHECK (voicemail_action IN ('hangup', 'leave_message')),
  max_concurrent   integer     NOT NULL DEFAULT 2 CHECK (max_concurrent BETWEEN 1 AND 20),
  created_by       uuid        REFERENCES platform.users (id) ON DELETE SET NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS campaigns_school_idx ON platform.campaigns (school_id, created_at DESC);

-- Campaign contacts are also the job queue: the worker claims due rows
-- with FOR UPDATE SKIP LOCKED, so several servers never call the same person.
CREATE TABLE IF NOT EXISTS platform.campaign_contacts (
  id               uuid        PRIMARY KEY,
  campaign_id      uuid        NOT NULL REFERENCES platform.campaigns (id) ON DELETE CASCADE,
  school_id        uuid        NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  phone            text        NOT NULL CHECK (phone ~ '^\+[1-9][0-9]{6,14}$'),
  name             text        NOT NULL DEFAULT '',
  variables        jsonb       NOT NULL DEFAULT '{}'::jsonb,
  status           text        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'calling', 'retry', 'done', 'failed')),
  last_result      text,
  attempts         integer     NOT NULL DEFAULT 0,
  next_attempt_at  timestamptz NOT NULL DEFAULT now(),
  last_call_id     uuid,
  locked_at        timestamptz,
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, phone)
);
CREATE INDEX IF NOT EXISTS campaign_contacts_queue_idx ON platform.campaign_contacts (campaign_id, status, next_attempt_at);
CREATE INDEX IF NOT EXISTS campaign_contacts_school_idx ON platform.campaign_contacts (school_id, campaign_id);

CREATE TABLE IF NOT EXISTS platform.calls (
  id                uuid        PRIMARY KEY,
  school_id         uuid        NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  agent_id          uuid        REFERENCES platform.agents (id) ON DELETE SET NULL,
  agent_name        text        NOT NULL DEFAULT '',
  phone_number_id   uuid        REFERENCES platform.phone_numbers (id) ON DELETE SET NULL,
  campaign_id       uuid        REFERENCES platform.campaigns (id) ON DELETE SET NULL,
  contact_id        uuid        REFERENCES platform.campaign_contacts (id) ON DELETE SET NULL,
  channel           text        NOT NULL DEFAULT 'phone' CHECK (channel IN ('phone', 'web')),
  direction         text        NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  from_number       text        NOT NULL DEFAULT '',
  to_number         text        NOT NULL DEFAULT '',
  carrier           text,
  carrier_call_sid  text,
  provider          text,
  status            text        NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'ringing', 'in_progress', 'transferring', 'completed', 'no_answer', 'busy', 'failed', 'voicemail', 'canceled')),
  end_reason        text,
  outcome           text,
  summary           text,
  mood              text        CHECK (mood IS NULL OR mood IN ('happy', 'neutral', 'frustrated')),
  mood_reason       text,
  needs_attention   boolean     NOT NULL DEFAULT false,
  callback_requested boolean    NOT NULL DEFAULT false,
  after_hours       boolean     NOT NULL DEFAULT false,
  is_test           boolean     NOT NULL DEFAULT false,
  answered_at       timestamptz,
  ended_at          timestamptz,
  duration_sec      integer     NOT NULL DEFAULT 0,
  cost_cents        numeric(10,2) NOT NULL DEFAULT 0,
  cost_detail       jsonb       NOT NULL DEFAULT '{}'::jsonb,
  created_by        uuid        REFERENCES platform.users (id) ON DELETE SET NULL,
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS calls_sid_idx ON platform.calls (carrier, carrier_call_sid) WHERE carrier_call_sid IS NOT NULL;
CREATE INDEX IF NOT EXISTS calls_school_idx ON platform.calls (school_id, created_at DESC);
CREATE INDEX IF NOT EXISTS calls_attention_idx ON platform.calls (school_id) WHERE needs_attention;
CREATE INDEX IF NOT EXISTS calls_campaign_idx ON platform.calls (school_id, campaign_id);

CREATE TABLE IF NOT EXISTS platform.call_messages (
  id         bigserial   PRIMARY KEY,
  call_id    uuid        NOT NULL REFERENCES platform.calls (id) ON DELETE CASCADE,
  school_id  uuid        NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  seq        integer     NOT NULL,
  role       text        NOT NULL CHECK (role IN ('user', 'agent', 'system')),
  agent_name text,
  content    text        NOT NULL CHECK (length(content) <= 8000),
  at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS call_messages_call_idx ON platform.call_messages (school_id, call_id, seq);

CREATE TABLE IF NOT EXISTS platform.call_actions (
  id         bigserial   PRIMARY KEY,
  call_id    uuid        NOT NULL REFERENCES platform.calls (id) ON DELETE CASCADE,
  school_id  uuid        NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  kind       text        NOT NULL,   -- tool, webhook, transfer_agent, transfer_human, message, after_hours, voicemail
  name       text        NOT NULL DEFAULT '',
  input      jsonb       NOT NULL DEFAULT '{}'::jsonb,
  output     jsonb       NOT NULL DEFAULT '{}'::jsonb,
  ok         boolean     NOT NULL DEFAULT true,
  at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS call_actions_call_idx ON platform.call_actions (school_id, call_id, at);
