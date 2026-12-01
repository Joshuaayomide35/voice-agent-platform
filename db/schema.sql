-- Chat history tables for the Nicky service.
-- Transcripts only (no audio). Every row carries school_id + user_id so every
-- query can be scoped to one admin. Chats are kept forever by default; if
-- retentionDays is set (admin page > Memory), older chats are deleted.

CREATE SCHEMA IF NOT EXISTS nicky;

CREATE TABLE IF NOT EXISTS nicky.conversations (
  id          uuid        PRIMARY KEY,
  school_id   text        NOT NULL,
  user_id     text        NOT NULL,
  started_at  timestamptz NOT NULL DEFAULT now(),
  ended_at    timestamptz,
  end_reason  text,
  seconds     integer,
  summary     text
);
-- Added later (safe to run again): AI summary, mood and the "needs attention" flag.
ALTER TABLE nicky.conversations ADD COLUMN IF NOT EXISTS mood            text;
ALTER TABLE nicky.conversations ADD COLUMN IF NOT EXISTS mood_reason     text;
ALTER TABLE nicky.conversations ADD COLUMN IF NOT EXISTS needs_attention boolean NOT NULL DEFAULT false;
ALTER TABLE nicky.conversations ADD COLUMN IF NOT EXISTS topics          text[]  NOT NULL DEFAULT '{}';
ALTER TABLE nicky.conversations ADD COLUMN IF NOT EXISTS reviewed_at     timestamptz;
CREATE INDEX IF NOT EXISTS conversations_attention_idx ON nicky.conversations (started_at DESC) WHERE needs_attention;
CREATE INDEX IF NOT EXISTS conversations_owner_idx   ON nicky.conversations (school_id, user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS conversations_started_idx ON nicky.conversations (started_at);

CREATE TABLE IF NOT EXISTS nicky.messages (
  id               bigserial   PRIMARY KEY,
  conversation_id  uuid        NOT NULL REFERENCES nicky.conversations (id) ON DELETE CASCADE,
  school_id        text        NOT NULL,
  user_id          text        NOT NULL,
  role             text        NOT NULL CHECK (role IN ('user', 'assistant')),
  content          text        NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_owner_idx        ON nicky.messages (school_id, user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS messages_conversation_idx ON nicky.messages (conversation_id, id);
CREATE INDEX IF NOT EXISTS messages_created_idx      ON nicky.messages (created_at);

-- Usage for cost tracking: chats and seconds per school per day.
-- No message content and no user ids, so it is not part of chat deletion.
CREATE TABLE IF NOT EXISTS nicky.usage_daily (
  day        date    NOT NULL,
  school_id  text    NOT NULL,
  chats      integer NOT NULL DEFAULT 0,
  seconds    bigint  NOT NULL DEFAULT 0,
  PRIMARY KEY (day, school_id)
);

-- A short profile per admin, built up by the assistant over time (training
-- progress, how comfortable they are with technology, open follow-ups).
-- Not chat content, so it is kept after old chats are deleted; it is removed
-- when the admin deletes their history.
CREATE TABLE IF NOT EXISTS nicky.user_profiles (
  school_id   text        NOT NULL,
  user_id     text        NOT NULL,
  profile     jsonb       NOT NULL DEFAULT '{}'::jsonb,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (school_id, user_id)
);
