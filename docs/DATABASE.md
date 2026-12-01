# Nicky database structure

Nicky uses its own PostgreSQL database, `nicky_agent`, with all tables in the
schema `nicky`. It is separate from the CRM database. Nicky never reads or writes
the CRM database: the CRM only tells Nicky who the admin is, through the signed
login token.

The full definition is in `db/schema.sql`. That file is safe to run again at any
time, because it only adds what is missing and never deletes anything. The update
script runs it automatically.

## How the tables connect

```
 One admin = (school_id, user_id)     both come from the CRM login token
        │
        ├── user_profiles     1 row per admin        what Nicky has learned about them
        │
        └── conversations     1 row per chat         when, how long, AI summary, mood, flag
                 │
                 └── messages   many rows per chat   every message, word for word
```

`usage_daily` is separate. It holds one row per school per day for cost
tracking, with no message text and no user ids.

Every row in `conversations`, `messages` and `user_profiles` carries both
`school_id` and `user_id`, and every query Nicky makes filters on both. That way
one admin can never see another admin's chats.

## Tables

### `nicky.user_profiles`: the admin's journey

There is one row per admin. Nicky updates it during and at the end of each chat
with the `update_profile` tool.

| Column | Type | Meaning |
|---|---|---|
| `school_id` | text | School id from the token (part of the primary key) |
| `user_id` | text | Admin id from the token, `sub` (part of the primary key) |
| `profile` | jsonb | See below |
| `updated_at` | timestamptz | Last change |

The `profile` JSON can contain these keys:

| Key | Example |
|---|---|
| `tech_level` | `"beginner"`, `"comfortable"` or `"advanced"` |
| `role` | `"office manager"` |
| `current_training` | `"Training #2"` |
| `trainings_completed` | `["Training #1"]` |
| `steps_completed` | `["T1-06", "T1-07"]` |
| `next_session_start` | `"T2-05c"` |
| `follow_ups` | `["Website path not decided"]` |
| `preferences` | `"short steps, prefers voice"` |
| `notes` | One or two short sentences |
| `sessions`, `first_seen`, `last_session` | Counted automatically |

Because the profile is jsonb, new keys can be added later without changing the
table.

### `nicky.conversations`: one row per chat

| Column | Type | Meaning |
|---|---|---|
| `id` | uuid | Primary key |
| `school_id`, `user_id` | text | Who the chat was with |
| `started_at`, `ended_at` | timestamptz | When the chat started and ended |
| `seconds` | integer | Length of the chat |
| `end_reason` | text | For example `user_ended`, `silence`, `max_duration` |
| `summary` | text | AI summary written after the chat (2 to 4 sentences) |
| `mood` | text | `happy`, `neutral` or `frustrated` |
| `mood_reason` | text | One sentence explaining the mood |
| `needs_attention` | boolean | `true` when someone on the team should follow up |
| `topics` | text[] | For example `{Locations, Training #1}` |
| `reviewed_at` | timestamptz | Set when a team member clicks "Mark as handled" |

### `nicky.messages`: the raw conversation

| Column | Type | Meaning |
|---|---|---|
| `id` | bigserial | Primary key, in order |
| `conversation_id` | uuid | Links to `conversations.id`. Deleted together with its chat. |
| `school_id`, `user_id` | text | Owner, repeated for safety and fast lookups |
| `role` | text | `user` (the admin) or `assistant` (Nicky) |
| `content` | text | What was said or typed, word for word. No audio is stored. |
| `created_at` | timestamptz | Time of the message |

### `nicky.usage_daily`: cost tracking

| Column | Type | Meaning |
|---|---|---|
| `day` | date | Day |
| `school_id` | text | School. Ends in `|openai` for OpenAI minutes. |
| `chats` | integer | Number of chats |
| `seconds` | bigint | Total talk time |

## How long data is kept

- **Chats and messages are kept forever by default.** You can change this in the
  admin page under Memory & privacy, with "Delete chats after (days)". `0` means
  never delete.
- **"Nicky looks back (days)"**, 30 by default, only controls how far back Nicky
  reads earlier chats when a new one starts. It never deletes anything.
- **Profiles** are kept until the admin uses "Delete my history" in the chat
  window.
- **Usage rows** are kept for about 400 days.

## After every chat

1. The chat row gets `ended_at`, `seconds` and `end_reason`.
2. A small, low-cost AI model reads the chat and writes `summary`, `mood`,
   `mood_reason`, `needs_attention` and `topics`. It uses OpenAI `gpt-4o-mini`
   when the OpenAI key is set, otherwise xAI `grok-3-mini`. You can change this
   with `SUMMARY_MODEL` and `SUMMARY_PROVIDER` in `.env`. `SUMMARY_MODEL=off`
   turns it off.
3. The next time this admin opens Nicky, she gets their profile, the summaries of
   their last chats and their last few messages, so she can pick up where they
   left off.
4. Frustrated or stuck admins appear under **Conversations → Only show chats
   that need attention** in the admin page.

## Users and permissions

| Role | Can do |
|---|---|
| `nicky_owner` | Owns the tables. Used only by the update script. |
| `nicky_app` | What the running service uses: read, insert, update and delete rows. It can't change tables. |

## Useful queries

```sql
-- Chats that need a person
SELECT started_at, school_id, user_id, mood, summary
FROM nicky.conversations WHERE needs_attention AND reviewed_at IS NULL
ORDER BY started_at DESC;

-- One admin's journey
SELECT profile FROM nicky.user_profiles WHERE school_id = '42' AND user_id = '1001';

-- Full transcript of one chat
SELECT role, content, created_at FROM nicky.messages
WHERE conversation_id = '...' ORDER BY id;
```
