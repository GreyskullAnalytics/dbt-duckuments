<p align="center"><img src="assets/logo.svg" width="96" alt="Duckuments logo"></p>

<h1 align="center">Duckuments</h1>
<p align="center"><em>dbt docs, with a quack.</em><br>
Publish your dbt projects into DuckDB or MotherDuck, and browse them in a MotherDuck Dive.</p>

---

Duckuments is two things that work together:

1. **A dbt package.** One command writes your project's models, sources, seeds, snapshots, exposures, columns, tests and lineage into plain tables.
2. **A MotherDuck Dive.** A single-file app that reads those tables and gives you something close to `dbt docs serve`: search, trees, model pages, lineage with dbt selectors, and a documentation coverage page.

> **Beta.** Duckuments is in beta (`0.2.0-beta.1`). It is tested against dbt 1.6 to 1.12 on DuckDB, but it has not yet been run end to end against MotherDuck in production, and the table layout may still change before 1.0. Pin a tag, read the [CHANGELOG](CHANGELOG.md) before upgrading, and please [open an issue](../../issues) with anything that breaks.

Many dbt projects and many environments can publish into **one** shared database, so a single Dive documents all of them.

![Lineage view](assets/screenshot-lineage.png)

## Contents

- [Why](#why)
- [How it works](#how-it-works)
- [Requirements and compatibility](#requirements-and-compatibility)
- [Quick start](#quick-start)
- [Installing the package](#installing-the-package)
- [Publishing](#publishing)
  - [With run-operation](#with-run-operation)
  - [Advanced: compiled SQL and run history](#advanced-compiled-sql-and-run-history)
  - [In CI](#in-ci)
  - [What each dbt command captures](#what-each-dbt-command-captures)
- [Configuration reference](#configuration-reference)
- [Many projects, many environments](#many-projects-many-environments)
- [Using Duckuments across a team](#using-duckuments-across-a-team)
- [The Dive](#the-dive)
  - [Setting it up](#setting-it-up)
  - [A tour](#a-tour)
  - [Selector syntax](#selector-syntax)
  - [Sharing it](#sharing-it)
- [Table reference](#table-reference)
- [How it compares with dbt docs](#how-it-compares-with-dbt-docs)
- [Warehouses other than DuckDB](#warehouses-other-than-duckdb)
- [Privacy and security](#privacy-and-security)
- [Upgrading](#upgrading)
- [Troubleshooting](#troubleshooting)
- [FAQ](#faq)
- [Limitations and roadmap](#limitations-and-roadmap)
- [Contributing](#contributing)
- [License](#license)

## Why

`dbt docs generate` produces a static site and a pile of JSON. That is fine for one project, but it is awkward when:

- you have several dbt projects and want one place to look,
- you want the documentation next to the data, behind the same sign-in and sharing model as everything else in MotherDuck,
- you want to query your own documentation with SQL ("which models have no tests?", "which columns are undocumented?").

Duckuments turns the documentation into tables, so all of that becomes ordinary SQL, and the Dive is just one way to read them.

## How it works

```
   dbt project A ─┐                                     ┌──────────────────────────┐
   dbt project B ─┼─ dbt run-operation duckuments.publish ─▶  docs_hub.duckuments.* │ ─▶  Duckuments Dive
   dbt project C ─┘   (run-operation)          └──────────────────────────┘     (project and
                      reads dbt's own `graph`           nodes · columns · edges · tests    environment
                      no manifest.json to load          project · run_results              dropdowns)
```

The macro reads the `graph` variable that dbt already has in memory while it runs. There is no `manifest.json` or `catalog.json` to find, upload or parse. Column types come from DuckDB's own catalog (`duckdb_columns()`), so columns you never documented still appear, flagged as undocumented.

Each publish **replaces only its own slice**, identified by `project_name` and `environment`. Re-publishing is safe, deleted models disappear from the docs, and other projects are untouched.

## Requirements and compatibility

| Requirement | Detail |
|---|---|
| dbt Core | 1.6 to 1.12 (see the table below) |
| Adapter | [`dbt-duckdb`](https://github.com/duckdb/dbt-duckdb), for DuckDB files, `md:` MotherDuck databases and DuckLake |
| Dive | A MotherDuck account. Dives read MotherDuck databases only |

A dbt package cannot declare a Python dependency, so the dbt-duckdb requirement is enforced when you run it: `publish` stops with a clear message if the target is not a DuckDB or MotherDuck target. See [Warehouses other than DuckDB](#warehouses-other-than-duckdb) if your project lives elsewhere.

**Tested versions.** CI runs the integration project (build, partial run, `docs generate`, `run-operation`) on each of these pairs:

| dbt-core | dbt-duckdb | Python | Result |
|---|---|---|---|
| 1.6 | 1.6 | 3.11 | passes |
| 1.7 | 1.7 | 3.11 | passes |
| 1.8 | 1.8 | 3.11 | passes |
| 1.9 | 1.9 | 3.12 | passes |
| 1.10 | 1.10 | 3.12 | passes |
| 1.11 | 1.11 | 3.12 | passes |
| 1.12 | 1.12 | 3.12 | passes |

(Latest patch release of each minor version, as of December 2026. The same matrix is in `.github/workflows/ci.yml`; the results above come from running that procedure locally, not from a CI run.)

Versions outside that table may work but are not tested. dbt v2 and dbt Fusion are not tested.

## Quick start

1. Add the package to `packages.yml` and run `dbt deps`:

   ```yaml
   packages:
     - git: "https://github.com/GreyskullAnalytics/dbt-duckuments.git"
       revision: v0.2.0-beta.1
   ```

2. Run your project as usual, then publish:

   ```bash
   dbt build
   dbt run-operation duckuments.publish --args '{database: docs_hub}'
   ```

   `docs_hub` is any database your target can write to, for example a MotherDuck database. Leave `database` out to write to the target database.

3. In MotherDuck, create a Dive from [`dive/duckuments.tsx`](dive/duckuments.tsx). In the `REQUIRED_DATABASES` line at the top, set `path` to your database (for example `md:docs_hub`).

4. Open the Dive and pick your project from the dropdown.

## Installing the package

**From git (works today):**

```yaml
packages:
  - git: "https://github.com/GreyskullAnalytics/dbt-duckuments.git"
    revision: v0.2.0-beta.1      # a release tag; pin one, do not track main
```

**From the dbt package hub** (once the package is listed there):

```yaml
packages:
  - package: GreyskullAnalytics/duckuments
    version: [">=0.2.0-beta.1", "<0.3.0"]
    install-prerelease: true   # needed while the only releases are betas
```

**From a local checkout**, useful when developing:

```yaml
packages:
  - local: ../dbt-duckuments
```

## Publishing

### With run-operation

```bash
dbt run-operation duckuments.publish
dbt run-operation duckuments.publish --args '{database: docs_hub, environment: prod, include_sql: false}'
```

This is the most explicit option and works on every supported dbt version. Publishing is always an explicit command. Duckuments installs no hooks, so it never writes anything unless you run it.

### Advanced: compiled SQL and run history

`run-operation` does not compile anything, so the **Compiled code** tab stays empty. If you want it, wire `publish` into an `on-run-end` of your own, which then hands it the run's `results`:

```yaml
# your dbt_project.yml (opt-in, and entirely your call)
on-run-end:
  - "{% if flags.WHICH in ['build', 'run'] %}{{ duckuments.publish(results=results) }}{% endif %}"
```

`duckuments.store_run_results(results)` can be called the same way to append each node's status and timing to `run_results`. Duckuments does not do either for you: dbt cannot add a subcommand such as `dbt duckuments publish`, and an automatic hook would publish on commands people did not mean it to.

### In CI

A typical production job publishes after the build:

```yaml
# .github/workflows/dbt.yml (excerpt)
- run: pip install dbt-core dbt-duckdb
- run: dbt deps
- run: dbt build --target prod
- run: dbt run-operation duckuments.publish --target prod --args '{database: docs_hub, environment: prod}'
  env:
    MOTHERDUCK_TOKEN: ${{ secrets.MOTHERDUCK_TOKEN }}
```

### What each dbt command captures

| Command | Structure, columns, tests, lineage | Compiled SQL | Notes |
|---|---|---|---|
| `dbt run-operation duckuments.publish` | yes | no | The supported way. Nothing is compiled |
| `publish` called from your own `on-run-end` after `build` or `run` | yes | **yes**, for the nodes that ran | [Advanced](#advanced-compiled-sql-and-run-history) |

Compiled SQL is **kept** between publishes: when a node's checksum has not changed, a publish that cannot see its compiled SQL leaves the stored copy alone. So `dbt run --select one_model` does not wipe the rest.

## Configuration reference

Every setting is a dbt var, and every macro argument overrides its var.

| Var | Argument | Default | What it does |
|---|---|---|---|
| `duckuments_database` | `database` | `duckuments_<account>` on MotherDuck, else the target database | Database the tables are written to. Point every project at the same one to share it |
| `duckuments_schema` | `target_schema` | `duckuments` | Schema inside that database |
| `duckuments_project_name` | `project` | dbt project name | Label shown in the Dive's project dropdown |
| `duckuments_environment` | `environment` | target name | Label for this publish, for example `dev`, `prod` |
| `duckuments_include_sql` | `include_sql` | `true` | `false` stores no raw or compiled SQL |
| `duckuments_create_database` | | `true` | Personal mode only: create the personal database if it is missing |
| `duckuments_owner` | | none | MotherDuck account that must be connected when publishing (see [teams](#using-duckuments-across-a-team)) |
| `duckuments_row_counts` | `row_counts` | `estimate` | `none`, `estimate` (from DuckDB's catalog, cheap) or `exact` (runs `count(*)` per table) |
| `duckuments_overview` | | none | Markdown for the Dive's Overview page |

Example, in `dbt_project.yml`:

```yaml
vars:
  duckuments_database: docs_hub
  duckuments_environment: "{{ target.name }}"
  duckuments_overview: |
    # Sales analytics
    Owned by the data team. Start with `fct_orders`.
  duckuments_row_counts: none
```

## Many projects, many environments

Point every project at the same database and they all appear in one Dive:

```yaml
# project A and project B both set
vars:
  duckuments_database: docs_hub
```

- `project_name` separates projects, `environment` separates dev from prod. The Dive shows a dropdown for each.
- Publishing project A never touches project B's rows.
- Writing to a database that is not your target works because the macro uses fully qualified names. With a file-based DuckDB target, attach the shared database in `profiles.yml` (tested with a DuckDB file; an `md:` path uses the same mechanism but has not been tested here):

  ```yaml
  my_project:
    outputs:
      dev:
        type: duckdb
        path: dev.duckdb
        attach:
          - path: shared_docs.duckdb
            alias: docs_hub
  ```

- Staging tables are named per invocation, so two publishes do not clash on them. A DuckDB file still allows only one writer at a time.

## Personal or team

- **Personal (the default on MotherDuck).** With nothing configured, `publish` writes to a database called `duckuments_<your-account>`, creating it if the connection allows. Only you own it. It is the quick way to try Duckuments or to work alone. `dbt run-operation duckuments.setup` shows where a publish would write, and changes nothing.
- **Team.** One shared database owned by a service account, published from CI. See below.
- **Your Dive.** The Dive is a file with one database path in it, and a Dive cannot read dbt config. `scripts/scaffold.sh` asks personal or team, then writes `duckuments-dive.tsx` with the right path. Import it into MotherDuck yourself. In personal mode the Dive is yours alone; in team mode an admin imports it once and shares it.
- On a plain DuckDB file there is no account, so Duckuments writes to the target's own database.

## Using Duckuments across a team

On MotherDuck only the account that **owns** a database can write to it, and shares are read-only even inside one organisation. If colleagues each publish with their own token, each ends up with their own `duckuments` database, and the Dive shows only one person's projects. Duckuments cannot prevent that on its own, so a team needs one owner:

1. An admin creates a **service account** and, as that account, creates the `duckuments` database (ownership cannot be transferred later).
2. Every project publishes from **CI** with that account's token, not from laptops.
3. Everyone else reads through a **share** granted to the organisation.
4. The Dive is imported **once** and shared, together with that database.
5. Set `duckuments_owner` to the service account's username and a publish from any other account stops with a clear message. Publishing into a share is also refused.

A template covers all of this: `templates/team-setup/` holds the admin SQL, a profile snippet and a GitHub Actions workflow, and `scripts/scaffold.sh [dbt-project]` copies the workflow into a project. Read `templates/team-setup/README.md` first. This pipeline has not yet been run against a real MotherDuck organisation.

## The Dive

### Setting it up

1. Open [`dive/duckuments.tsx`](dive/duckuments.tsx).
2. Change the `path` in this line to your database. Keep the alias:

   ```ts
   export const REQUIRED_DATABASES = [{ type: 'database', path: 'md:docs_hub', alias: 'dbt_docs' }];
   ```
3. If you changed `duckuments_schema`, change `SCHEMA` below it to match.
4. Save it as a Dive in MotherDuck.

The Dive only ever reads. It does not write to your database.

### A tour

![A model page](assets/screenshot-model.png)

| Tab | What it gives you |
|---|---|
| **Overview** | Your project overview (Markdown from `duckuments_overview`), counts by resource type, packages, schemas, dbt version, when it was published |
| **Explore** | Search across names, descriptions, columns, tags **and SQL**. Filter by type, package and tag. Sort by rows, columns, documentation or tests. Shows where each result matched |
| **Tree** | The project tree (package, folder, node) or the database tree (database, schema, relation) |
| **Lineage** | A layered graph driven by [dbt selectors](#selector-syntax), with exclusions and resource type filters. Click to focus, double-click to open |
| **Coverage** | Share of columns described, models without tests or descriptions, sources without freshness, and the biggest documentation gaps |
| **Node page** | Description (rendered Markdown), details, freshness, depends on and referenced by, columns with types and tests, test configuration, meta and config, source and compiled SQL |

The header has a **project** dropdown, an **environment** dropdown (when a project has more than one) and a light and dark switch.

### Selector syntax

The lineage box accepts the common dbt selection syntax:

| Selector | Selects |
|---|---|
| `fct_orders` | That node |
| `+fct_orders` | It and everything upstream |
| `fct_orders+` | It and everything downstream |
| `+fct_orders+` | Both directions |
| `2+fct_orders+1` | Two levels upstream, one downstream |
| `tag:finance` | Nodes with that tag |
| `resource_type:source` | By resource type |
| `package:my_package` | By package |
| `path:models/marts` | By folder |
| `schema:gold` | By schema |
| `config.materialized:table` | By materialization |
| `source:raw_data` | Sources from a source name |
| `stg_*` | Name wildcards |
| `a b` | Union (space) |
| `tag:core,resource_type:model` | Intersection (comma) |

The exclude box takes the same syntax. The `@` operator, `state:`, `result:` and `exposure:` methods are not supported.

### Sharing it

Sharing a Dive does **not** share the data it reads. To let teammates use the Dive you need both:

1. Share the Dive from the Share dialog in MotherDuck.
2. Share the database it reads, for example:

   ```sql
   CREATE SHARE docs_share FROM docs_hub (ACCESS RESTRICTED, VISIBILITY DISCOVERABLE, UPDATE AUTOMATIC);
   GRANT READ ON SHARE docs_share TO ROLE explorer;
   ```

   Only the share's owner can run the `GRANT`. MotherDuck also has a `share_dive_data` tool that shares the databases a Dive queries with the Dive's viewers. See MotherDuck's [Dives guide](https://motherduck.com/docs/key-tasks/dives/) and [CREATE SHARE](https://motherduck.com/docs/sql-reference/motherduck-sql-reference/create-share/) pages for current options.

## Table reference

All tables live in `<database>.<schema>` (default schema `duckuments`). The first two columns of every table are `project_name` and `environment`, and they are always the key to filter by.

### `nodes`

One row per model, seed, snapshot, analysis, source and exposure.

| Column | Type | Notes |
|---|---|---|
| `unique_id` | varchar | dbt's unique id, for example `model.shop.fct_orders` |
| `resource_type` | varchar | `model`, `seed`, `snapshot`, `analysis`, `source`, `exposure` |
| `name` | varchar | Sources are `source_name.table_name` |
| `package_name` | varchar | |
| `database_name`, `schema_name`, `relation_name` | varchar | Where it lives in the warehouse. Null for exposures and analyses |
| `description` | varchar | Markdown, with `{{ doc() }}` blocks already resolved by dbt |
| `materialization` | varchar | `table`, `view`, `incremental`, ... `source` for sources |
| `file_path` | varchar | Path inside the package |
| `tags_json`, `meta_json`, `config_json` | varchar | JSON |
| `raw_sql`, `compiled_sql` | varchar | Null when `include_sql` is false. `compiled_sql` is only filled when `publish` is given a run's `results` (see Advanced) |
| `checksum` | varchar | Lets compiled SQL be kept across partial runs |
| `loader`, `source_name`, `loaded_at_field`, `freshness_json` | varchar | Sources. `freshness_json` is only set when a threshold is configured |
| `group_name`, `access`, `contract_enforced`, `language` | varchar, boolean | Model governance |
| `version`, `latest_version`, `deprecation_date` | varchar | Model versions |
| `owner_name`, `owner_email`, `maturity`, `url`, `exposure_type` | varchar | Exposures |
| `estimated_rows` | bigint | From DuckDB's catalog, or exact when `duckuments_row_counts: exact`. Null when unknown |

### `columns`

Documented columns joined to what actually exists in the database.

| Column | Type | Notes |
|---|---|---|
| `unique_id` | varchar | The node it belongs to |
| `column_name` | varchar | |
| `ordinal` | bigint | Position in the table. Null if not found in the database |
| `description` | varchar | |
| `data_type` | varchar | The real type from the database, falling back to the declared type |
| `is_declared` | boolean | Listed in your YAML |
| `exists_in_database` | boolean | Found in the database. A declared column that is not found is flagged in the Dive |
| `has_description` | boolean | Non-empty description |
| `tags_json`, `meta_json` | varchar | JSON |

### `edges`

`parent_id`, `child_id`. One row per dependency between two nodes of the same project.

### `tests`

One row per data test.

| Column | Type | Notes |
|---|---|---|
| `test_id`, `test_name` | varchar | |
| `test_type` | varchar | `unique`, `not_null`, `accepted_values`, ... or `singular` |
| `node_id`, `column_name` | varchar | What it tests. `column_name` is null for model-level tests |
| `severity`, `where_clause`, `warn_if`, `error_if` | varchar | Test configuration |
| `store_failures` | boolean | |
| `kwargs_json`, `tags_json` | varchar | JSON |
| `package_name` | varchar | |

### `project`

One row per publish: `dbt_version`, `target_name`, `adapter`, `invocation_id`, `command`, `published_at`, `includes_sql`, `duckuments_version` and `overview`.

### `run_results` (optional)

Appended, never replaced: `invocation_id`, `run_at`, `unique_id`, `status`, `execution_seconds`, `rows_affected`, `message`. Only written when you call `duckuments.store_run_results(results)` from your own `on-run-end`.

### Handy queries

```sql
-- Models with no tests
select n.project_name, n.name
from docs_hub.duckuments.nodes n
left join docs_hub.duckuments.tests t
  on t.node_id = n.unique_id and t.project_name = n.project_name and t.environment = n.environment
where n.resource_type = 'model' and t.node_id is null;

-- Undocumented columns, worst offenders first
select project_name, unique_id, count(*) as undocumented
from docs_hub.duckuments.columns
where not has_description
group by all
order by undocumented desc
limit 20;
```

## How it compares with dbt docs

The aim is to give you what `dbt docs serve` gives you. Where it cannot, this table says so.

| dbt docs feature | Duckuments | Notes |
|---|---|---|
| Project overview page | Partly | Set the `duckuments_overview` var. dbt does not let a package read the `__overview__` docs block |
| Project tree and database tree | Yes | **Tree** tab |
| Search | Yes | Names, descriptions, columns, tags and SQL |
| Model, seed, snapshot, analysis pages | Yes | Details, description, columns, tests, depends on, referenced by, code |
| Markdown descriptions and `{{ doc() }}` blocks | Yes | Rendered by dbt before publishing; the Dive renders Markdown |
| Column types and descriptions | Yes | Types come from the live database |
| Tests on each column | Yes | Plus a test table with severity and configuration |
| Source pages, loader, freshness thresholds | Yes | |
| Exposures with owner, maturity, URL | Yes | |
| Tags, meta, config | Yes | |
| Compiled code tab | Yes | Only with the advanced setup, see [above](#what-each-dbt-command-captures) |
| Lineage graph with `--select` and `--exclude` | Yes | Common selectors only |
| Filter lineage by resource type and package | Yes | Type buttons, `package:` selector |
| Catalog stats (row counts) | Partly | Estimated or exact rows. No size on disk or last modified |
| Contracts, access, groups, model versions | Partly | Shown as details. Constraints are not shown |
| Macros pages | No | dbt does not expose macros to Jinja in a package |
| Metrics, semantic models, saved queries | No | Planned |
| Unit tests | No | Planned |
| Works without a database | No | The Dive reads MotherDuck |
| **Several projects in one place** | **Yes** | Not possible with dbt docs |
| **Several environments** | **Yes** | |
| **Documentation coverage page** | **Yes** | |
| **Query your docs with SQL** | **Yes** | They are plain tables |

## Warehouses other than DuckDB

The Dive reads MotherDuck, so the documentation has to land there. If your dbt project builds in Snowflake, BigQuery or similar, add a second output that points at DuckDB or MotherDuck and publish with it:

```yaml
# profiles.yml
my_project:
  target: prod
  outputs:
    prod:
      type: snowflake
      # ...
    docs:
      type: duckdb
      path: "md:docs_hub"
```

```bash
dbt run-operation duckuments.publish --target docs
```

dbt parses the project against that target, so database and schema names in the docs reflect the `docs` target, and column types fall back to the types you declared in YAML because the real tables are not in DuckDB. **This is untested against non-DuckDB warehouses.** If you try it, please open an issue with what you found.

## Privacy and security

- The package only reads dbt's in-memory `graph` and writes tables. It makes no network calls of its own.
- Descriptions, column names, file paths and (by default) SQL are copied into the database. Treat the database as being as sensitive as your code. Set `include_sql: false` to leave all SQL out.
- Dive and data sharing are separate in MotherDuck, see [Sharing it](#sharing-it). A Dive that you share still only shows people what they can already read.
- Keep your MotherDuck token in an environment variable or CI secret. Never commit it.
- The Dive builds its queries from the project and environment dropdown values and escapes quotes in them.

## Upgrading

**0.1.x to 0.2.0-beta.1.** Run `publish` once with the new version. The tables are migrated in place: new columns are added, and rows from 0.1 that have no project key are removed during the next publish. Update the Dive to the 0.2.0 file, and change `DB_PATH` (0.1) to the `path` inside `REQUIRED_DATABASES`.

Adding a column in a future release is non-breaking. The package adds missing columns on the next publish.

## Troubleshooting

**`duckuments writes to DuckDB or MotherDuck ... target is type ...`**
Your target is another warehouse. See [Warehouses other than DuckDB](#warehouses-other-than-duckdb).

**The Dive says it could not read the Duckuments tables.**
Check that `path` in `REQUIRED_DATABASES` is the database you published to, that `SCHEMA` matches `duckuments_schema`, and that you have run `publish` at least once.

**The Dive shows "Nothing published yet".**
The `project` table is empty. Run `dbt run-operation duckuments.publish`.

**Column types are empty or missing.**
Types come from `duckdb_columns()` for the relation named in the node. If you publish before the models exist, or publish from a different database than the one dbt built in, there is nothing to read, and you get the declared types only. Build first.

**Compiled SQL is empty.**
`run-operation` does not compile. See [Advanced](#advanced-compiled-sql-and-run-history).

**`Could not set lock on file`.**
DuckDB files allow one writer. Close the other process that has the file open, or publish to MotherDuck.

**My model count is higher than I expected.**
Installed packages are included. Use the package filter on the Explore tab, or `package:my_project` in the lineage selector.

## FAQ

**Can I use this without a MotherDuck account?**
The tables work in any DuckDB, and you can query them there. The Dive needs MotherDuck.

**Does it replace dbt docs?**
It covers most of what dbt docs shows, and adds multi-project and SQL access. See [the comparison](#how-it-compares-with-dbt-docs). Keep dbt docs if you need macro pages.

**Does publishing slow my runs down?**
A publish runs a handful of queries plus batched inserts. On the test projects (under 20 nodes) it takes well under a second, and the cost grows with node count, so measure it on yours. `duckuments_row_counts: exact` is the setting most likely to be slow, because it counts every table.

**Does it work with DuckLake?**
Not tested yet. The tables it writes are plain DuckDB tables, so a DuckLake database should work as the destination, but treat that as unverified. Estimated row counts may be empty for DuckLake tables; `exact` counts them.

**What happens when I delete a model?**
The next publish of that project and environment removes it. Nothing else changes.

**Can I keep history of what the docs looked like?**
Not yet. Only `run_results` keeps history. Each publish replaces the previous slice.

**Why is the package called `duckuments`?**
It is a duck, and it is documentation. We did not try very hard.

## Limitations and roadmap

Known limits:

- Dives can only read MotherDuck, so the documentation has to be there.
- No macros, metrics, semantic models, saved queries or unit tests yet.
- Large projects: the lineage graph draws up to 150 nodes at a time. Use a selector.
- Compiled SQL needs the advanced `on-run-end` setup.
- Selector support is a subset of dbt's.
- Only tested against the dbt and dbt-duckdb versions listed above.

Ideas for later:

- Show `run_results` in the Dive (pass and fail history, timings).
- Metrics, semantic models and saved queries.
- A loader for `manifest.json` and `catalog.json`, so projects on other warehouses can publish without a DuckDB target.
- Documentation history across publishes.
- A Python wrapper CLI, if people want a single command.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). In short: `integration_tests/` holds a small dbt project, `scripts/check_published.py` checks what it publishes, and CI runs both across dbt 1.6 to 1.12.

## License

Apache-2.0. See [LICENSE](LICENSE).
