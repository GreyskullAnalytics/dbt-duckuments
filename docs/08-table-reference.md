# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="Duckuments logo"/> Table reference

[Home](../README.md) > [Docs](00-index.md) > Table reference

Every table and column Duckuments writes, and handy queries.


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
from duckuments.duckuments.nodes n
left join duckuments.duckuments.tests t
  on t.node_id = n.unique_id and t.project_name = n.project_name and t.environment = n.environment
where n.resource_type = 'model' and t.node_id is null;

-- Undocumented columns, worst offenders first
select project_name, unique_id, count(*) as undocumented
from duckuments.duckuments.columns
where not has_description
group by all
order by undocumented desc
limit 20;
```

---
Previous: [The Dive](07-dive.md) | Next: [How it compares with dbt docs](09-compared-with-dbt-docs.md)

<sub>Duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
