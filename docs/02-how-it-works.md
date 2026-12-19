# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> How it works

[Home](../README.md) > [Docs](00-index.md) > How it works

Why dbt-duckuments exists, and what a publish does.

## Why

`dbt docs generate` produces a static site and a pile of JSON. That is fine for one project, but it is awkward when:

- you have several dbt projects and want one place to look,
- you want the documentation next to the data, behind the same sign-in and sharing model as everything else in MotherDuck,
- you want to query your own documentation with SQL ("which models have no tests?", "which columns are undocumented?").

dbt-duckuments turns the documentation into tables, so all of that becomes ordinary SQL, and the Dive is just one way to read them.

## How it works

```
dbt project A ─┐
dbt project B ─┼─ dbt run-operation duckuments.publish ─▶ ┌─────────────────────────────────────┐    ┌───────────────┐
dbt project C ─┘   reads dbt's own `graph`                │ duckuments.dbtdocs.*                │ ─▶ │ dbt-duckuments    │
                   no manifest.json to load              │ nodes · columns · edges · tests     │    │ Dive          │
                                                         │ project · run_results               │    │ (project and  │
                                                         └─────────────────────────────────────┘    │ environment   │
                                                                                                    │ dropdowns)    │
                                                                                                    └───────────────┘
```

The macro reads the `graph` variable that dbt already has in memory while it runs. There is no `manifest.json` or `catalog.json` to find, upload or parse. Column types come from DuckDB's own catalog (`duckdb_columns()`), so columns you never documented still appear, flagged as undocumented.

Each publish **replaces only its own slice**, identified by `project_name` and `environment`. Re-publishing is safe, deleted models disappear from the docs, and other projects are untouched.

---
Previous: [Getting started](01-getting-started.md) | Next: [Requirements and compatibility](03-compatibility.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
