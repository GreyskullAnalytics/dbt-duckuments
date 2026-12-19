-- OPTIONAL. The first publish from CI does all of this by itself (vars duckuments_owner, duckuments_share, duckuments_share_role).
-- Run this only if you prefer to set the database up by hand. Every statement is safe to repeat.
-- ADMIN, run once. Replace the names to suit.
-- Run this as the SERVICE ACCOUNT that will own the database, not as yourself:
-- only the owning account can write to a MotherDuck database, and ownership cannot be transferred later.

CREATE DATABASE IF NOT EXISTS duckuments;

-- Let everyone in the organisation read it (never write to it).
CREATE SHARE IF NOT EXISTS duckuments_share FROM duckuments (ACCESS RESTRICTED, VISIBILITY DISCOVERABLE, UPDATE AUTOMATIC);
GRANT READ ON SHARE duckuments_share TO ROLE explorer;

-- Optional: the service account also needs READ access to the databases your dbt projects build into,
-- so publish can look up column types and row counts. Share each of them to the service account.
