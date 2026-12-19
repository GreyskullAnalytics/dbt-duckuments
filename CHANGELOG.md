# Changelog

## 0.2.0-beta.1

Beta: tested on DuckDB with dbt 1.6 to 1.12 and the dbt 2.0 release candidate (2.0.0rc15); not yet exercised against MotherDuck in production. The table layout may change before 1.0.

Many projects, one database, and a Dive that reads a lot more of dbt.

Package
- Default schema is `dbtdocs` (was `duckuments`), so queries read `duckuments.dbtdocs.nodes` and a database called `duckuments` no longer has a schema of the same name. Set `duckuments_schema` to keep another name.
- `require-dbt-version` is now `>=1.6.0,<3.0.0`. The old `<2.0.0` bound only let the 2.0 release candidates through because pre-releases sort below the final release.
- Every table now carries `project_name` and `environment`, so any number of dbt projects (and environments) can publish to one shared database. Each publish replaces only its own slice.
- Tables are created if missing, and missing columns are added on upgrade. Tables from 0.1.0 are migrated in place.
- New `database` argument and `duckuments_database` var: write to a database other than the target.
- Publishing stays a single explicit command, `dbt run-operation duckuments.publish`. There is deliberately no automatic hook, so nobody publishes by accident.
- `publish` accepts an optional `results` argument (from your own `on-run-end`) to capture compiled SQL, and `store_run_results(results)` appends run history. Both are for advanced use and off unless you wire them up.
- New metadata: tags, meta, config, group, access, contract, language, model version, deprecation date, source loader and freshness, exposure owner, maturity and URL, estimated row counts, test configuration, analyses.
- A clear error when the target is not DuckDB or MotherDuck.
- Personal mode: on MotherDuck, with no database configured, `publish` writes to `duckuments_<account>` (created if missing, switch off with `duckuments_create_database: false`). `duckuments.setup` shows the resolved mode and database without writing.
- `scripts/scaffold.sh` asks personal or team and writes a Dive file with the right database path.
- Team setup: `templates/team-setup/` (admin SQL, profile, GitHub Actions workflow)  New `duckuments_owner` var, and publishing into a MotherDuck share is refused with an explanation.
- `run_results` now carries `project_name` and `environment`.

Dive
- Project and environment dropdowns.
- Overview page, project and database trees, search across names, descriptions, columns, tags and SQL.
- Lineage takes dbt selectors (`+model`, `2+model+1`, `tag:`, `package:`, `resource_type:` and more), exclusions and resource type filters.
- Model page: details, Markdown descriptions, freshness, tests with configuration, meta and config, source and compiled code.

## 0.1.0

First version: `publish` run-operation and a single-project Dive.
