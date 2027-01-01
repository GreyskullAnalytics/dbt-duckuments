# Changelog

## 0.1.0

First release. A pre-release: names, table layouts and settings are not yet fixed.

Package
- `dbt run-operation duckuments.publish` writes a project's models, sources, seeds, snapshots, exposures, columns, tests, lineage, semantic models, metrics, saved queries and unit tests into DuckDB or MotherDuck tables. Many projects and environments can share one database.
- A `history` table records counts and documentation coverage for each publish. Run results and compiled SQL are optional, through your own `on-run-end`.
- `setup_ci` writes a GitHub Actions workflow that publishes the project, creates a read-only share and deploys the Dive.
- `deploy_dive` and `deploy_guide` create or update the Dive, and a MotherDuck Guide that teaches AI agents the tables.

Dive
- Overview, project and database trees, search, node pages, lineage with dbt selectors, documentation coverage and history.
