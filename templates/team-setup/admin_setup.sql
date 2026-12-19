-- ADMIN, run once. Replace the names to suit.
-- Run this as the SERVICE ACCOUNT that will own the database, not as yourself:
-- only the owning account can write to a MotherDuck database, and ownership cannot be transferred later.

CREATE DATABASE duckuments;

-- Let everyone in the organisation read it (never write to it).
CREATE SHARE duckuments_share FROM duckuments (ACCESS RESTRICTED, VISIBILITY DISCOVERABLE, UPDATE AUTOMATIC);
GRANT READ ON SHARE duckuments_share TO ROLE explorer;

-- Optional: the service account also needs READ access to the databases your dbt projects build into,
-- so publish can look up column types and row counts. Share each of them to the service account.
