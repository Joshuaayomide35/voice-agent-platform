-- Platform tables (schema "platform") on the Azure server. Safe to run again,
-- after every update that changes db/platform.sql. Run from the service folder:
--
--   sudo -u postgres psql -d nicky_agent -f deploy/db-platform.sql
--
-- The tables belong to nicky_owner; the service login (nicky_app) can only
-- read and write rows, like the Nicky tables from deploy/db-setup.sql.
\set ON_ERROR_STOP on
SET ROLE nicky_owner;
\ir ../db/schema.sql
\ir ../db/platform.sql
RESET ROLE;
GRANT USAGE ON SCHEMA nicky, platform TO nicky_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA nicky, platform TO nicky_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA nicky, platform TO nicky_app;
\echo 'Platform tables are up to date.'
