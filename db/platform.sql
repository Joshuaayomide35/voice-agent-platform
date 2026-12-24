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

-- ============================================================
-- Phase 4: CRM integration, Platform API keys, signed webhooks.
-- Secrets are referenced by name: Key Vault / environment first, then the
-- encrypted fallback in platform.secrets (AES-256-GCM, key PLATFORM_ENCRYPTION_KEY).
-- ============================================================

-- Encrypted secrets a school enters in the admin (CRM token, webhook signing
-- secret, its own Twilio account). Names are generated (S_...), never chosen.
CREATE TABLE IF NOT EXISTS platform.secrets (
  id          uuid        PRIMARY KEY,
  school_id   uuid        NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  name        text        NOT NULL CHECK (name ~ '^S_[A-Z0-9_]{4,80}$'),
  value_enc   text        NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (name)
);
CREATE INDEX IF NOT EXISTS secrets_school_idx ON platform.secrets (school_id);

CREATE TABLE IF NOT EXISTS platform.crm_connections (
  id               uuid        PRIMARY KEY,
  school_id        uuid        NOT NULL UNIQUE REFERENCES platform.schools (id) ON DELETE CASCADE,
  mode             text        NOT NULL DEFAULT 'sandbox' CHECK (mode IN ('sandbox', 'live')),
  base_url         text        NOT NULL DEFAULT '',
  auth_secret_ref  text        NOT NULL DEFAULT '' CHECK (auth_secret_ref = '' OR auth_secret_ref ~ '^[A-Z][A-Z0-9_]{0,80}$'),
  auth_header      text        NOT NULL DEFAULT 'Authorization',
  auth_scheme      text        NOT NULL DEFAULT 'Bearer',
  endpoints        jsonb       NOT NULL DEFAULT '{}'::jsonb,
  field_mapping    jsonb       NOT NULL DEFAULT '{}'::jsonb,
  last_test_at     timestamptz,
  last_test_ok     boolean,
  last_test_note   text,
  updated_at       timestamptz NOT NULL DEFAULT now()
);

-- Sandbox CRM: a small built-in CRM per school for end-to-end tests.
CREATE TABLE IF NOT EXISTS platform.crm_sandbox_records (
  id          uuid        PRIMARY KEY,
  school_id   uuid        NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  kind        text        NOT NULL CHECK (kind IN ('student', 'lead', 'lesson', 'note', 'task')),
  person_id   uuid,
  phone       text,
  data        jsonb       NOT NULL DEFAULT '{}'::jsonb,
  status      text        NOT NULL DEFAULT 'active',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS crm_sandbox_school_idx ON platform.crm_sandbox_records (school_id, kind, created_at DESC);
CREATE INDEX IF NOT EXISTS crm_sandbox_phone_idx ON platform.crm_sandbox_records (school_id, phone);

-- Platform API keys. Only the SHA-256 hash is stored. A key with no school is
-- a platform key (super admin only, scope schools:write) -- the one exception,
-- like super-admin users.
CREATE TABLE IF NOT EXISTS platform.api_keys (
  id            uuid        PRIMARY KEY,
  school_id     uuid        REFERENCES platform.schools (id) ON DELETE CASCADE,
  name          text        NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  key_hash      text        NOT NULL UNIQUE,
  key_prefix    text        NOT NULL,
  scopes        text[]      NOT NULL DEFAULT '{}',
  created_by    uuid        REFERENCES platform.users (id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_used_at  timestamptz,
  revoked       boolean     NOT NULL DEFAULT false,
  revoked_at    timestamptz,
  CHECK (school_id IS NOT NULL OR 'schools:write' = ANY (scopes))
);
CREATE INDEX IF NOT EXISTS api_keys_school_idx ON platform.api_keys (school_id, created_at DESC);

CREATE TABLE IF NOT EXISTS platform.webhooks (
  id           uuid        PRIMARY KEY,
  school_id    uuid        NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  url          text        NOT NULL,
  description  text        NOT NULL DEFAULT '',
  events       text[]      NOT NULL DEFAULT '{}',
  secret_ref   text        NOT NULL CHECK (secret_ref ~ '^[A-Z][A-Z0-9_]{0,80}$'),
  active       boolean     NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS webhooks_school_idx ON platform.webhooks (school_id);

CREATE TABLE IF NOT EXISTS platform.webhook_deliveries (
  id              uuid        PRIMARY KEY,
  webhook_id      uuid        NOT NULL REFERENCES platform.webhooks (id) ON DELETE CASCADE,
  school_id       uuid        NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  event           text        NOT NULL,
  payload         jsonb       NOT NULL,
  status          text        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'delivering', 'succeeded', 'failed')),
  attempts        integer     NOT NULL DEFAULT 0,
  next_retry_at   timestamptz NOT NULL DEFAULT now(),
  last_status     integer,
  last_error      text,
  attempt_log     jsonb       NOT NULL DEFAULT '[]'::jsonb,
  is_test         boolean     NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now(),
  delivered_at    timestamptz
);
CREATE INDEX IF NOT EXISTS webhook_deliveries_queue_idx ON platform.webhook_deliveries (status, next_retry_at);
CREATE INDEX IF NOT EXISTS webhook_deliveries_hook_idx ON platform.webhook_deliveries (school_id, webhook_id, created_at DESC);

-- Phone numbers: how the school brought the number.
--   platform   bought / assigned from the platform's Twilio account
--   forwarded  the school forwards its existing number to this one
--   byo_twilio the school's own Twilio account (credential_ref S_...)
--   sip        the school's SIP trunk
ALTER TABLE platform.phone_numbers ADD COLUMN IF NOT EXISTS source         text NOT NULL DEFAULT 'platform';
ALTER TABLE platform.phone_numbers ADD COLUMN IF NOT EXISTS forward_from   text;
ALTER TABLE platform.phone_numbers ADD COLUMN IF NOT EXISTS caller_id_e164 text;
ALTER TABLE platform.phone_numbers ADD COLUMN IF NOT EXISTS caller_id_status text NOT NULL DEFAULT 'none';
ALTER TABLE platform.phone_numbers ADD COLUMN IF NOT EXISTS sip_uri        text;
ALTER TABLE platform.phone_numbers DROP CONSTRAINT IF EXISTS phone_numbers_source_check;
ALTER TABLE platform.phone_numbers ADD CONSTRAINT phone_numbers_source_check CHECK (source IN ('platform', 'forwarded', 'byo_twilio', 'sip'));
ALTER TABLE platform.phone_numbers DROP CONSTRAINT IF EXISTS phone_numbers_caller_id_status_check;
ALTER TABLE platform.phone_numbers ADD CONSTRAINT phone_numbers_caller_id_status_check CHECK (caller_id_status IN ('none', 'pending', 'verified'));
ALTER TABLE platform.calls ADD COLUMN IF NOT EXISTS caller_name text;

-- ============================================================
-- Phase 5: follow-ups, alerts, usage & cost.
-- ============================================================
ALTER TABLE platform.calls   ADD COLUMN IF NOT EXISTS handled_by uuid REFERENCES platform.users (id) ON DELETE SET NULL;
ALTER TABLE platform.calls   ADD COLUMN IF NOT EXISTS handled_at timestamptz;
CREATE INDEX IF NOT EXISTS calls_followups_idx ON platform.calls (school_id, created_at DESC) WHERE (needs_attention OR callback_requested) AND handled_at IS NULL;
-- { emails: [...], on_callback: bool, on_needs_attention: bool }
ALTER TABLE platform.schools ADD COLUMN IF NOT EXISTS notifications jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Per-minute rates in US cents. school_id NULL = the platform default; a row
-- with a school_id overrides it for that school.
CREATE TABLE IF NOT EXISTS platform.usage_rates (
  id           uuid          PRIMARY KEY,
  school_id    uuid          REFERENCES platform.schools (id) ON DELETE CASCADE,
  carrier_in   numeric(8,3)  NOT NULL CHECK (carrier_in  >= 0),
  carrier_out  numeric(8,3)  NOT NULL CHECK (carrier_out >= 0),
  grok         numeric(8,3)  NOT NULL CHECK (grok   >= 0),
  openai       numeric(8,3)  NOT NULL CHECK (openai >= 0),
  updated_by   uuid          REFERENCES platform.users (id) ON DELETE SET NULL,
  updated_at   timestamptz   NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS usage_rates_school_idx ON platform.usage_rates (school_id) WHERE school_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS usage_rates_platform_idx ON platform.usage_rates ((true)) WHERE school_id IS NULL;

-- Daily roll-up (school time zone) of calls and web chats: AI minutes by
-- provider + carrier minutes, priced with usage_rates. Rebuilt from calls.
CREATE TABLE IF NOT EXISTS platform.usage_daily (
  school_id        uuid          NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  day              date          NOT NULL,
  agent_id         uuid,
  agent_name       text          NOT NULL DEFAULT '',
  channel          text          NOT NULL CHECK (channel IN ('phone', 'web')),
  direction        text          NOT NULL,
  provider         text          NOT NULL DEFAULT '',
  calls            integer       NOT NULL DEFAULT 0,
  answered         integer       NOT NULL DEFAULT 0,
  ai_seconds       integer       NOT NULL DEFAULT 0,
  carrier_minutes  integer       NOT NULL DEFAULT 0,
  ai_cents         numeric(12,3) NOT NULL DEFAULT 0,
  carrier_cents    numeric(12,3) NOT NULL DEFAULT 0,
  total_cents      numeric(12,3) NOT NULL DEFAULT 0,
  updated_at       timestamptz   NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS usage_daily_key ON platform.usage_daily (school_id, day, coalesce(agent_id, '00000000-0000-0000-0000-000000000000'::uuid), channel, direction, provider);

-- Every alert we sent (or only logged, when no email service is set up).
CREATE TABLE IF NOT EXISTS platform.notification_log (
  id          bigserial   PRIMARY KEY,
  school_id   uuid        NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  call_id     uuid        REFERENCES platform.calls (id) ON DELETE SET NULL,
  kind        text        NOT NULL,
  recipients  text[]      NOT NULL DEFAULT '{}',
  subject     text        NOT NULL DEFAULT '',
  body        text        NOT NULL DEFAULT '',
  status      text        NOT NULL CHECK (status IN ('sent', 'logged', 'failed')),
  provider    text,
  error       text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notification_log_school_idx ON platform.notification_log (school_id, created_at DESC);

-- ============================================================
-- Conversational flow agents + strict per-agent knowledge.
-- mode: single_prompt (instructions) or flow (nodes in "flow", compiled
-- to the session prompt). knowledge: { mode: school|selected, strict, ids }
--   school   = this agent's own guides + every school-wide and global guide
--   selected = this agent's own guides + only the guides listed in ids
-- Both are versioned with the rest of the agent.
-- ============================================================
ALTER TABLE platform.agents ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'single_prompt';
ALTER TABLE platform.agents ADD COLUMN IF NOT EXISTS flow jsonb;
ALTER TABLE platform.agents ADD COLUMN IF NOT EXISTS knowledge jsonb NOT NULL DEFAULT '{"mode": "school", "strict": false, "ids": []}'::jsonb;
DO $$ BEGIN
  ALTER TABLE platform.agents ADD CONSTRAINT agents_mode_check CHECK (mode IN ('single_prompt', 'flow'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Explicit scope of every guide (always in step with school_id / agent_id).
ALTER TABLE platform.kb_documents ADD COLUMN IF NOT EXISTS scope text GENERATED ALWAYS AS (
  CASE WHEN school_id IS NULL THEN 'global' WHEN agent_id IS NULL THEN 'school_shared' ELSE 'agent_only' END) STORED;

-- Agent global settings (speech, transcription, call, security, post-call
-- extraction, memory, agent webhook): one versioned jsonb. See src/platform/agent-settings.js.
ALTER TABLE platform.agents ADD COLUMN IF NOT EXISTS settings jsonb NOT NULL DEFAULT '{}'::jsonb;
-- Post-call extraction results (the agent's extraction fields).
ALTER TABLE platform.calls ADD COLUMN IF NOT EXISTS extracted jsonb;

-- Exact OpenAI credit per call (from Realtime response.done usage), tokens and latency.
ALTER TABLE platform.calls ADD COLUMN IF NOT EXISTS openai_cost_usd numeric(12,6);
ALTER TABLE platform.calls ADD COLUMN IF NOT EXISTS input_tokens integer;
ALTER TABLE platform.calls ADD COLUMN IF NOT EXISTS output_tokens integer;
ALTER TABLE platform.calls ADD COLUMN IF NOT EXISTS cached_tokens integer;
ALTER TABLE platform.calls ADD COLUMN IF NOT EXISTS avg_latency_ms integer;
ALTER TABLE platform.calls ADD COLUMN IF NOT EXISTS usage_detail jsonb;
-- Sub-cent precision so a $0.0274 web call isn't rounded to $0.03.
DO $$ BEGIN
  IF (SELECT numeric_scale FROM information_schema.columns WHERE table_schema = 'platform' AND table_name = 'calls' AND column_name = 'cost_cents') < 4 THEN
    ALTER TABLE platform.calls ALTER COLUMN cost_cents TYPE numeric(12,4);
  END IF;
END $$;

-- Student assistant: Nicky inside the student portal (one per school, like the in-app assistant).
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'agents_type_check' AND pg_get_constraintdef(oid) LIKE '%student_assistant%') THEN
    ALTER TABLE platform.agents DROP CONSTRAINT IF EXISTS agents_type_check;
    ALTER TABLE platform.agents ADD CONSTRAINT agents_type_check CHECK (type IN ('sales', 'service', 'onboarding', 'reminders', 'all_in_one', 'in_app_assistant', 'student_assistant', 'custom'));
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS agents_one_student_idx ON platform.agents (school_id) WHERE type = 'student_assistant';

-- ============================================================
-- Milestone 2
-- ============================================================
-- Platform-wide settings set by the platform admin (not school data): one row per key.
CREATE TABLE IF NOT EXISTS platform.platform_settings (
  key         text        PRIMARY KEY CHECK (key ~ '^[a-z_]{2,60}$'),
  value       jsonb       NOT NULL DEFAULT '{}'::jsonb,
  updated_by  uuid        REFERENCES platform.users (id) ON DELETE SET NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Call logs sent to the DSS CRM (one per finished call), with retries. See src/platform/crm-logs.js.
CREATE TABLE IF NOT EXISTS platform.crm_log_deliveries (
  id            uuid        PRIMARY KEY,
  school_id     uuid        NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  call_id       uuid        REFERENCES platform.calls (id) ON DELETE SET NULL,
  is_test       boolean     NOT NULL DEFAULT false,
  payload       jsonb       NOT NULL,
  status        text        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'delivering', 'succeeded', 'failed')),
  attempts      integer     NOT NULL DEFAULT 0,
  next_retry_at timestamptz NOT NULL DEFAULT now(),
  last_status   integer,
  last_error    text,
  delivered_at  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS crm_log_call_idx ON platform.crm_log_deliveries (call_id) WHERE call_id IS NOT NULL AND NOT is_test;
CREATE INDEX IF NOT EXISTS crm_log_due_idx ON platform.crm_log_deliveries (next_retry_at) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS crm_log_school_idx ON platform.crm_log_deliveries (school_id, created_at DESC);

-- Prepaid minutes (Milestone 2). Off = no limit (as before). On = calls use the balance;
-- at zero, new calls stop (a call already running finishes). See src/platform/minutes.js.
ALTER TABLE platform.schools ADD COLUMN IF NOT EXISTS minutes_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE platform.schools ADD COLUMN IF NOT EXISTS minutes_balance numeric(12,2) NOT NULL DEFAULT 0;
ALTER TABLE platform.schools ADD COLUMN IF NOT EXISTS minutes_low_alert integer NOT NULL DEFAULT 30 CHECK (minutes_low_alert BETWEEN 0 AND 100000);
CREATE TABLE IF NOT EXISTS platform.minute_ledger (
  id            uuid          PRIMARY KEY,
  school_id     uuid          NOT NULL REFERENCES platform.schools (id) ON DELETE CASCADE,
  kind          text          NOT NULL CHECK (kind IN ('top_up', 'correction', 'call')),
  minutes       numeric(12,2) NOT NULL,          -- + added, - used
  balance_after numeric(12,2) NOT NULL,
  call_id       uuid          REFERENCES platform.calls (id) ON DELETE SET NULL,
  note          text          NOT NULL DEFAULT '' CHECK (length(note) <= 300),
  created_by    uuid          REFERENCES platform.users (id) ON DELETE SET NULL,
  created_at    timestamptz   NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS minute_ledger_call_idx ON platform.minute_ledger (call_id) WHERE kind = 'call' AND call_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS minute_ledger_school_idx ON platform.minute_ledger (school_id, created_at DESC);

-- Agent templates made by the platform admin (Milestone 2). school_id NULL = offered to every school
-- (the platform library pattern). body is an agent file (src/platform/agent-import.js), without
-- anything that belongs to one school (guides, phone numbers, webhooks, transfers).
CREATE TABLE IF NOT EXISTS platform.agent_templates (
  id          uuid        PRIMARY KEY,
  school_id   uuid        REFERENCES platform.schools (id) ON DELETE CASCADE,
  name        text        NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  description text        NOT NULL DEFAULT '' CHECK (length(description) <= 300),
  type        text        NOT NULL DEFAULT 'custom',
  body        jsonb       NOT NULL,
  status      text        NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'hidden')),
  created_by  uuid        REFERENCES platform.users (id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS agent_templates_school_idx ON platform.agent_templates (school_id, status);

-- Website agent (Milestone 2): one chat and voice widget per school for its own website.
-- public_key goes in the embed code; it only works on the allowed websites.
CREATE TABLE IF NOT EXISTS platform.website_widgets (
  school_id       uuid        PRIMARY KEY REFERENCES platform.schools (id) ON DELETE CASCADE,
  public_key      text        NOT NULL UNIQUE CHECK (public_key ~ '^wk_[A-Za-z0-9]{20,40}$'),
  agent_id        uuid        REFERENCES platform.agents (id) ON DELETE SET NULL,
  enabled         boolean     NOT NULL DEFAULT false,
  allowed_origins text[]      NOT NULL DEFAULT '{}',
  title           text        NOT NULL DEFAULT 'Questions? Ask us' CHECK (length(title) BETWEEN 1 AND 60),
  welcome         text        NOT NULL DEFAULT '' CHECK (length(welcome) <= 300),
  color           text        NOT NULL DEFAULT '#005696' CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  chat_enabled    boolean     NOT NULL DEFAULT true,
  voice_enabled   boolean     NOT NULL DEFAULT true,
  position        text        NOT NULL DEFAULT 'right' CHECK (position IN ('left', 'right')),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- Dialer (auto-enroll campaigns). standard = a list you upload; auto = contacts are added by
-- themselves: from calls that match the rules, or sent in through the API (e.g. new leads from the CRM).
-- enroll: { rules: { callback_requested, after_hours, needs_attention, missed, all_callers }, delay_minutes }
ALTER TABLE platform.campaigns ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'standard';
ALTER TABLE platform.campaigns ADD COLUMN IF NOT EXISTS enroll jsonb NOT NULL DEFAULT '{}'::jsonb;
DO $$ BEGIN
  ALTER TABLE platform.campaigns ADD CONSTRAINT campaigns_kind_chk CHECK (kind IN ('standard', 'auto'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Conductor: the AI assistant that works the platform for a user. One row per chat.
-- school_id is the school the chat works on (NULL only for a platform admin who hasn't picked one).
CREATE TABLE IF NOT EXISTS platform.conductor_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES platform.users(id) ON DELETE CASCADE,
  school_id uuid REFERENCES platform.schools(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  messages jsonb NOT NULL DEFAULT '[]'::jsonb,
  pending jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- The agent the user had open when they started the chat from the agent editor.
ALTER TABLE platform.conductor_chats ADD COLUMN IF NOT EXISTS agent_id uuid REFERENCES platform.agents(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS conductor_chats_user_idx ON platform.conductor_chats (user_id, updated_at DESC);
