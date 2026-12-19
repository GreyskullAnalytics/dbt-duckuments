# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> Table reference

[Home](../README.md) > [Docs](00-index.md) > Table reference

Every table and column dbt-duckuments writes, and handy queries.


All tables live in `<database>.<schema>` (default schema `dbtdocs`). The first two columns of every table are `project_name` and `environment`, and they are always the key to filter by.

If the tables are in a share, attach it first so you can query it: see [Querying the tables yourself](07-dive.md#sharing-it).

### `nodes`

One row per model, seed, snapshot, analysis, source, exposure, semantic model, metric, saved query and unit test. Semantic models, metrics, saved queries and unit tests have no relation, columns or SQL of their own; their definition is in `details_json`.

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
| `details_json` | varchar | JSON, for semantic models, metrics, saved queries and unit tests only. A unit test holds `model`, `given` and `expect`; a metric its `metric_type`, `type_params` and `filter`; a semantic model its `entities`, `dimensions` and `measures`; a saved query its `query_params` and `exports` |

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

### `history`

One row per publish, appended and never replaced: `invocation_id`, `published_at`, and counts: `nodes_total`, `models`, `sources`, `seeds`, `snapshots`, `tests`, `unit_tests`, `metrics`, `semantic_models`, `columns_total`, `columns_described`, `models_without_tests`, `models_without_description`, `sources_without_freshness`. The Dive's History tab draws documentation coverage from it. Set the var `duckuments_keep_history: false` to stop writing it.

### `run_results` (optional)

Appended, never replaced: `invocation_id`, `run_at`, `unique_id`, `status`, `execution_seconds`, `rows_affected`, `message`. Only written when you call `duckuments.store_run_results(results)` from your own `on-run-end`.

### Guide for AI agents

[`guides/duckuments.md`](../guides/duckuments.md) is a short MotherDuck Guide that explains these tables to an AI agent (how they join, what to filter on, the traps), with queries that have been run. It is optional. To publish it to your account:

```bash
dbt run-operation duckuments.deploy_guide                                  # private to you
dbt run-operation duckuments.deploy_guide --args '{access: organization}'  # readable by your organisation
```

It names your database and schema in its examples, so give it the same vars as `publish`. Run it again to update it. CI can do it for you: see [Using it across a team](06-teams.md).

### Handy queries

```sql
-- How documentation coverage has moved, publish by publish
select published_at, round(100.0 * columns_described / nullif(columns_total, 0)) as pct_columns_described
from duckuments.dbtdocs.history
where project_name = 'my_project' and environment = 'prod'
order by published_at;

-- Models with no tests
select n.project_name, n.name
from duckuments.dbtdocs.nodes n
left join duckuments.dbtdocs.tests t
  on t.node_id = n.unique_id and t.project_name = n.project_name and t.environment = n.environment
where n.resource_type = 'model' and t.node_id is null;

-- Undocumented columns, worst offenders first
select project_name, unique_id, count(*) as undocumented
from duckuments.dbtdocs.columns
where not has_description
group by all
order by undocumented desc
limit 20;
```

---
Previous: [The Dive](07-dive.md) | Next: [How it compares with dbt docs](09-compared-with-dbt-docs.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
