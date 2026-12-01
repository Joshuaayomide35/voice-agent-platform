-- One-time database setup for the Nicky service. Run as the postgres admin
-- from the service folder (needs sudo):
--
--   sudo -u postgres psql -v app_password='CHOOSE-A-LONG-RANDOM-PASSWORD' -f deploy/db-setup.sql
--
-- It creates:
--   nicky_agent   a separate database (nothing is written to the main app's database)
--   nicky_owner   owns the tables (cannot log in)
--   nicky_app     the login the service uses: can only read/write/delete rows,
--                 cannot create, change or drop tables, and cannot reach other databases
-- Then set in .env:
--   DATABASE_URL=postgres://nicky_app:THE-PASSWORD@127.0.0.1:5432/nicky_agent

\set ON_ERROR_STOP on

\if :{?app_password}
\else
  \echo 'ERROR: app_password is required. Run with:  -v app_password=YOUR-PASSWORD'
  \quit
\endif

CREATE ROLE nicky_owner NOLOGIN;
CREATE ROLE nicky_app LOGIN PASSWORD :'app_password' CONNECTION LIMIT 20;

CREATE DATABASE nicky_agent OWNER nicky_owner;
REVOKE ALL ON DATABASE nicky_agent FROM PUBLIC;
GRANT CONNECT ON DATABASE nicky_agent TO nicky_app;

\connect nicky_agent
REVOKE ALL ON SCHEMA public FROM PUBLIC;

SET ROLE nicky_owner;
\ir ../db/schema.sql
RESET ROLE;

GRANT USAGE ON SCHEMA nicky TO nicky_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA nicky TO nicky_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA nicky TO nicky_app;

\echo 'Done. Database nicky_agent and user nicky_app are ready.'
