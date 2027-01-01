# dbt-duckuments: the tables

## When to use

Read this before answering questions about a dbt project's documentation: which models, sources or columns exist, what is described or tested, how nodes depend on each other, and how documentation coverage has changed. The tables are written by the dbt-duckuments package (`dbt run-operation duckuments.publish`) and live in `__DB__.__SCHEMA__`.

## How the tables are laid out

Every table starts with `project_name` and `environment`. Many dbt projects and environments share one database, so **always filter on both** (or group by them), otherwise a count adds up several projects or the same project in dev and prod.

A publish replaces only its own project and environment slice, so these tables show the **current** state. The one exception is `history`, which keeps one row per publish.

| Table | One row per | Use it for |
| --- | --- | --- |
| `nodes` | model, seed, snapshot, analysis, source, exposure, semantic model, metric, saved query or unit test | What exists, where it lives, its description, SQL and config |
| `columns` | column of a node | Types, descriptions, documentation coverage |
| `edges` | dependency (`parent_id` to `child_id`) | Lineage |
| `tests` | data test | What is tested, and how |
| `project` | publish (latest per project and environment) | dbt version, adapter, when it was last published |
| `history` | publish, appended | Coverage and counts over time |
| `run_results` | node per run, appended | Run status and timing. Only present if the project stores run results |

### `nodes`

`unique_id` is dbt's id, for example `model.shop.fct_orders`, and joins to `columns.unique_id`, `edges.parent_id` and `edges.child_id`, and `tests.node_id`. `resource_type` is one of `model`, `seed`, `snapshot`, `analysis`, `source`, `exposure`, `semantic_model`, `metric`, `saved_query`, `unit_test`. A source's `name` is `source_name.table_name`.

Useful columns: `name`, `package_name`, `description` (Markdown), `materialization`, `database_name`, `schema_name`, `relation_name` (where it lives in the warehouse), `file_path`, `raw_sql`, `compiled_sql`, `estimated_rows`, `freshness_json` (sources, only when a threshold is set), `group_name`, `access`, `owner_name` and `owner_email` (exposures). `tags_json`, `meta_json` and `config_json` are JSON text: read them with `json_extract_string(meta_json, '$.owner')`. Semantic models, metrics, saved queries and unit tests keep their definition in `details_json`.

### `columns`

`unique_id`, `column_name`, `ordinal`, `data_type` (the real type from the database, falling back to the declared one), `description`, and three flags: `is_declared` (listed in the YAML), `exists_in_database`, `has_description`.

### `edges`, `tests`, `project`, `history`, `run_results`

- `edges`: `parent_id`, `child_id`. Only dependencies inside one project.
- `tests`: `test_id`, `test_name`, `test_type` (`unique`, `not_null`, `accepted_values`, `relationships`, `singular`, and others), `node_id` and `column_name` (what it tests; `column_name` is null for a model-level test), `severity`, `where_clause`, `warn_if`, `error_if`, `store_failures`, `kwargs_json`, `tags_json`, `package_name`.
- `project`: `dbt_version`, `target_name`, `adapter`, `invocation_id`, `command`, `published_at`, `includes_sql`, `duckuments_version`, `overview`.
- `history`: `invocation_id`, `published_at`, and counts: `nodes_total`, `models`, `sources`, `seeds`, `snapshots`, `tests`, `unit_tests`, `metrics`, `semantic_models`, `columns_total`, `columns_described`, `models_without_tests`, `models_without_description`, `sources_without_freshness`.
- `run_results`: `invocation_id`, `run_at`, `unique_id` (joins to `nodes`), `status`, `execution_seconds`, `rows_affected`, `message`. One row per node per run.

## Examples

Which projects are published, and when:

```sql
select project_name, environment, dbt_version, adapter, published_at
from __DB__.__SCHEMA__.project
order by published_at desc;
```

Models with no tests:

```sql
select n.project_name, n.environment, n.name
from __DB__.__SCHEMA__.nodes n
left join __DB__.__SCHEMA__.tests t
  on t.node_id = n.unique_id and t.project_name = n.project_name and t.environment = n.environment
where n.resource_type = 'model' and t.node_id is null
order by 1, 2, 3;
```

Models with the most undocumented columns:

```sql
select n.project_name, n.environment, n.name, count(*) as undocumented
from __DB__.__SCHEMA__.columns c
join __DB__.__SCHEMA__.nodes n
  on n.unique_id = c.unique_id and n.project_name = c.project_name and n.environment = c.environment
where n.resource_type = 'model' and not c.has_description
group by all
order by undocumented desc
limit 20;
```

Everything upstream of a model, with the number of levels:

```sql
with recursive up as (
  select e.parent_id, 1 as levels
  from __DB__.__SCHEMA__.edges e
  join __DB__.__SCHEMA__.nodes n
    on n.unique_id = e.child_id and n.project_name = e.project_name and n.environment = e.environment
  where n.name = 'fct_orders' and n.project_name = 'my_project' and n.environment = 'prod'
  union
  select e.parent_id, up.levels + 1
  from up
  join __DB__.__SCHEMA__.edges e
    on e.child_id = up.parent_id and e.project_name = 'my_project' and e.environment = 'prod'
)
select p.name, p.resource_type, min(up.levels) as levels
from up
join __DB__.__SCHEMA__.nodes p
  on p.unique_id = up.parent_id and p.project_name = 'my_project' and p.environment = 'prod'
group by all
order by levels, p.name;
```

Documentation coverage over time:

```sql
select published_at, round(100.0 * columns_described / nullif(columns_total, 0), 1) as pct_columns_described
from __DB__.__SCHEMA__.history
where project_name = 'my_project' and environment = 'prod'
order by published_at;
```

Sources with no freshness check:

```sql
select project_name, environment, name
from __DB__.__SCHEMA__.nodes
where resource_type = 'source' and freshness_json is null
order by 1, 2, 3;
```

## Pitfalls

- Forgetting `project_name` and `environment` double counts. Environment names are whatever the pipeline set (by default the dbt target name), so check `select distinct project_name, environment from __DB__.__SCHEMA__.project` first.
- Most tables hold the current state only. For change over time use `history`; the documentation itself is replaced on every publish and deleted models disappear.
- `compiled_sql` is usually null (it needs the run's results) and `raw_sql` is null when the project publishes with `include_sql: false`.
- `estimated_rows` is an estimate, and null when unknown. `freshness_json` is null unless a threshold is configured, so a null means "no check", not "fresh".
- A column with `is_declared` true and `exists_in_database` false is in the YAML but not in the built table, usually a stale doc or an unbuilt model.
- Lineage is dbt's own dependency graph, not column level. Semantic models, metrics, saved queries and unit tests have no columns or SQL of their own, so use `details_json`.
- A shared copy can trail a publish by a few minutes.

## Sources and checks

- The tables are defined in `macros/tables.sql` of the dbt-duckuments package. Full reference: `docs/08-table-reference.md` in the repository.
- Every example above was run against a real published project before this Guide was released.
