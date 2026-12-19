# Changelog

## 0.2.0-beta.12

Dive
- The lineage graph shows each node's schema under its name (and in the hover text).

## 0.2.0-beta.11

Package
- New `deploy_guide` macro: creates or updates a MotherDuck Guide (`guides/duckuments.md`) that teaches AI agents what the tables mean, how they join and the traps to avoid. Optional: the reusable workflow takes `deploy-guide` and `guide-access`, and `setup_ci` takes `deploy_guide`.
- The reusable workflow takes `overview`: Markdown for the Dive's Overview page.
- `AGENTS.md`: setup instructions for an AI coding agent working in your dbt repository.
- `scripts/check_guide.py` (run in CI) fails if a table or column in `macros/tables.sql` is missing from the Guide.

## 0.2.0-beta.10

Housekeeping
- Neutral example names (`analytics_prod`, `source_database`) in the workflow, `setup_ci` and templates.
- Removed the superseded manual team route (`scripts/scaffold.sh` and the team-setup admin files). `setup_ci`, `deploy_dive` and the reusable workflow replace it.
- Docs refreshed: teams, configuration, publishing, privacy, FAQ and limitations. The owner-check error points at the teams page.

## 0.2.0-beta.9

Package
- The reusable workflow takes `target-database` and `dbt-vars`, and `setup_ci` takes `target_database` and `dbt_vars`, so the pipeline documents the production database rather than the service account's default one and the project's default vars.

## 0.2.0-beta.8

Package
- When `publish` creates or finds the share, it logs the `ATTACH` command for it, so people can query the tables themselves.

## 0.2.0-beta.7

Package
- The reusable workflow grants the Dive to the same role as the share (`share-role`, default `explorer`) unless `dive-grant` says otherwise. MotherDuck warns "Unshared databases" when a Dive is granted to the whole organization but its share only to a role.
- `deploy_dive` removes an earlier organisation-wide grant when it grants a role.

## 0.2.0-beta.6

Package
- `deploy_dive` marks the Dive `ready` (set `duckuments_dive_status` or `status: draft` to change that).
- `deploy_dive` makes the Dive read the share (`duckuments_share`) instead of the database, so other people can open it without an "Unshared databases" warning. Without a share it reads the database, which only its owner can open.

## 0.2.0-beta.5

Package
- `setup_ci` takes `add_package: true`, and the reusable workflow a `package-revision` input, to add dbt-duckuments to the project in CI only. For projects that cannot list it in their own `packages.yml`.

## 0.2.0-beta.4

Package and Dive
- The product is now called dbt-duckuments, in the docs, the logo and the Dive. The dbt package name (`duckuments`), its macros, its settings and the default database name are unchanged, so `dbt run-operation duckuments.publish` still works.
- The default Dive title for `deploy_dive` is now `dbt-duckuments`. A Dive you deployed earlier under the title `Duckuments` is not found again, so delete it, or pass `title: Duckuments`.

## 0.2.0-beta.3

Package
- `setup_ci` takes `trigger: release` to run the workflow only when a GitHub release is published, instead of on every push to `main`.

## 0.2.0-beta.2

Set up a team pipeline from the package.

Package
- `dbt run-operation duckuments.deploy_dive` creates or updates the Dive in MotherDuck from the copy that ships in the package, with MotherDuck's Dive SQL functions, and can grant it to your organisation or a role. Like `publish`, it only runs when you run it.
- `dbt run-operation duckuments.setup_ci` writes the workflow file into your repository, so setting up the pipeline is one command and one secret.
- A reusable GitHub Actions workflow (`.github/workflows/publish-and-deploy.yml`) publishes, creates the database and share, and deploys the Dive, so a dbt repository needs one short workflow file.
- Team mode creates the database and its read-only share on the first publish from the service account (the `duckuments_owner` check runs first), via `duckuments_share` and `duckuments_share_role`. No setup SQL needed.

## 0.2.0-beta.1

Beta: tested on DuckDB with dbt 1.6 to 1.12 and the dbt 2.0 release candidate (2.0.0rc15); a publish to MotherDuck has been run, but the team pipeline has not. The table layout may change before 1.0.

Many projects, one database, and a Dive that reads a lot more of dbt.

Package
- Every table now carries `project_name` and `environment`, so any number of dbt projects (and environments) can publish to one shared database. Each publish replaces only its own slice.
- Tables are created if missing, and missing columns are added on upgrade.
- New `database` argument and `duckuments_database` var: write to a database other than the target.
- Publishing stays a single explicit command, `dbt run-operation duckuments.publish`. There is deliberately no automatic hook, so nobody publishes by accident.
- `publish` accepts an optional `results` argument (from your own `on-run-end`) to capture compiled SQL, and `store_run_results(results)` appends run history. Both are for advanced use and off unless you wire them up.
- New metadata: tags, meta, config, group, access, contract, language, model version, deprecation date, source loader and freshness, exposure owner, maturity and URL, estimated row counts, test configuration, analyses.
- A clear error when the target is not DuckDB or MotherDuck.
- Semantic models, metrics, saved queries and unit tests are published as nodes, with their definition in a new `details_json` column.
- A `history` table gets one row per publish (counts and documentation coverage). Turn it off with `duckuments_keep_history: false`.
- `store_run_results` writes to the same database as `publish` (it used to ignore personal mode).
- `templates/dive-blueprint/` and `scripts/scaffold_blueprint.sh` deploy the Dive with MotherDuck Blueprints. Optional; validated, and planned against a real account, but not deployed from GitHub Actions yet.
- Personal mode: on MotherDuck, with no database configured, `publish` writes to `duckuments_<account>` (created if missing, switch off with `duckuments_create_database: false`). `duckuments.setup` shows the resolved mode and database without writing.
- `scripts/scaffold.sh` asks personal or team and writes a Dive file with the right database path.
- Team setup: `templates/team-setup/` (admin SQL, profile, GitHub Actions workflow)  New `duckuments_owner` var, and publishing into a MotherDuck share is refused with an explanation.
- `run_results` now carries `project_name` and `environment`.

Dive
- Project and environment dropdowns.
- Overview page, project and database trees, search across names, descriptions, columns, tags and SQL.
- History tab: documentation coverage over time, and (when run results are stored) recent runs with pass, fail and slowest nodes.
- A Back button on node pages returns you to the tab or node you came from. Explore and Tree leave the semantic layer and unit tests out until you switch them on, and the page background fills the whole frame.
- Pages for semantic models, metrics, saved queries and unit tests (a unit test shows its given and expected rows). They are kept out of the lineage graph until switched on.
- Lineage takes dbt selectors (`+model`, `2+model+1`, `tag:`, `package:`, `resource_type:` and more), exclusions and resource type filters.
- Model page: details, Markdown descriptions, freshness, tests with configuration, meta and config, source and compiled code.
