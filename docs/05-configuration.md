# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> Configuration

[Home](../README.md) > [Docs](00-index.md) > Configuration

Every setting, many projects in one database, personal or team.

## Configuration reference

Every setting is a dbt var, and every macro argument overrides its var.

| Var | Argument | Default | What it does |
|---|---|---|---|
| `duckuments_database` | `database` | `duckuments_<account>` on MotherDuck, else the target database | Database the tables are written to. Point every project at the same one to share it |
| `duckuments_schema` | `target_schema` | `dbtdocs` | Schema inside that database |
| `duckuments_project_name` | `project` | dbt project name | Label shown in the Dive's project dropdown |
| `duckuments_environment` | `environment` | target name | Label for this publish, for example `dev`, `prod` |
| `duckuments_include_sql` | `include_sql` | `true` | `false` stores no raw or compiled SQL |
| `duckuments_create_database` | | `true` | Create the database if it is missing: in personal mode, or in team mode when `duckuments_owner` is set (the owner check runs first). `false` stops it |
| `duckuments_owner` | | none | MotherDuck account that must be connected when publishing (see [teams](06-teams.md)) |
| `duckuments_share` | | none | Team mode only (needs `duckuments_owner`): create a read-only share of the database with this name, if it does not exist. Safe to repeat. `deploy_dive` also makes the Dive read this share, which is what lets other people open it |
| `duckuments_share_role` | | none | With `duckuments_share`: grant read on the share to this MotherDuck role, for example `explorer` |
| `duckuments_dive_title` | `title` | `dbt-duckuments` | For `deploy_dive`: the Dive's title, also how it is found again to update it |
| `duckuments_dive_grant` | `grant` | `none` | For `deploy_dive`: `organization`, `none`, or a MotherDuck role that may open the Dive |
| `duckuments_dive_status` | `status` | `ready` | For `deploy_dive`: `ready`, `draft`, `endorsed` (needs an admin) or `archived` |
| `duckuments_dive_path` | `path` | `dbt_packages/duckuments/dive/duckuments.tsx` | For `deploy_dive`: where the Dive source is, if you changed `packages-install-path` |
| `duckuments_guide_access` | `access` | `user` | For `deploy_guide`: `user` (only you) or `organization` |
| `duckuments_guide_title` | `title` | `dbt-duckuments: the tables` | For `deploy_guide`: the Guide's title, also how it is found again to update it |
| `duckuments_guide_topic` | `topic` | `dbt-duckuments/tables` | For `deploy_guide`: the topic path, used when the Guide is first created |
| `duckuments_guide_path` | `path` | `dbt_packages/duckuments/guides/duckuments.md` | For `deploy_guide`: where the Guide source is, if you change `packages-install-path` |
| `duckuments_row_counts` | `row_counts` | `estimate` | `none`, `estimate` (from DuckDB's catalog, cheap) or `exact` (runs `count(*)` per table) |
| `duckuments_overview` | | none | Markdown for the Dive's Overview page |
| `duckuments_keep_history` | | `true` | Append a row to `history` on every publish, for the Dive's History tab. `false` stops it |

Example, in `dbt_project.yml`:

```yaml
vars:
  duckuments_database: duckuments
  duckuments_environment: "{{ target.name }}"
  duckuments_overview: |
    # Sales analytics
    Owned by the data team. Start with `fct_orders`.
  duckuments_row_counts: none
```

In the CI pipeline, pass the same Markdown as the workflow input `overview` instead (it is sent to `publish` as `duckuments_overview`), so the project's own files stay untouched.

## Many projects, many environments

Point every project at the same database and they all appear in one Dive:

```yaml
# project A and project B both set
vars:
  duckuments_database: duckuments
```

- `project_name` separates projects, `environment` separates dev from prod. The Dive shows a dropdown for each.
- Publishing project A never touches project B's rows.
- Writing to a database that is not your target works because the macro uses fully qualified names. With a file-based DuckDB target, attach the shared database in `profiles.yml` (tested with a DuckDB file, and with an `md:` target publishing into a second MotherDuck database. On MotherDuck a connection to `md:project_db` can only see that database, so attach the other one, for example `- path: "md:duckuments"` with `alias: duckuments`, or publish fails with `Catalog "duckuments" does not exist`):

  ```yaml
  my_project:
    outputs:
      dev:
        type: duckdb
        path: dev.duckdb
        attach:
          - path: shared_docs.duckdb
            alias: duckuments
  ```

- Staging tables are named per invocation, so two publishes do not clash on them. A DuckDB file still allows only one writer at a time.

## Personal or team

- **Personal (the default on MotherDuck).** With nothing configured, `publish` writes to a database called `duckuments_<your-account>`, creating it if the connection allows. Only you own it. It is the quick way to try dbt-duckuments or to work alone. `dbt run-operation duckuments.setup` shows where a publish would write, and changes nothing.
- **Team.** One shared database owned by a service account, published from CI. See below.
- **Your Dive.** The Dive is a file with one database path in it, and a Dive cannot read dbt config. `dbt run-operation duckuments.deploy_dive` creates it in MotherDuck from the copy in the package, with the right path filled in (see [The Dive](07-dive.md)). In personal mode the Dive is yours alone; in team mode the pipeline deploys it and shares it.
- On a plain DuckDB file there is no account, so dbt-duckuments writes to the target's own database.

---
Previous: [Publishing](04-publishing.md) | Next: [Using dbt-duckuments across a team](06-teams.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
