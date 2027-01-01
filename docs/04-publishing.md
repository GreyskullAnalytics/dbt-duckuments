# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> Publishing

[Home](../README.md) > [Docs](00-index.md) > Publishing

The publish command, CI, and what each dbt command captures.


### With run-operation

```bash
dbt run-operation duckuments.publish
dbt run-operation duckuments.publish --args '{database: duckuments, environment: prod, include_sql: false}'
```

This is the most explicit option and works on every supported dbt version. Publishing is always an explicit command. dbt-duckuments installs no hooks, so it never writes anything unless you run it.

### Advanced: compiled SQL and run history

`run-operation` does not compile anything, so the **Compiled code** tab stays empty. If you want it, wire `publish` into an `on-run-end` of your own, which then hands it the run's `results`:

```yaml
# your dbt_project.yml (opt-in, and entirely your call)
on-run-end:
  - "{% if flags.WHICH in ['build', 'run'] %}{{ duckuments.publish(results=results) }}{% endif %}"
```

`duckuments.store_run_results(results)` can be called the same way to append each node's status and timing to `run_results`. dbt-duckuments does not do either for you: dbt cannot add a subcommand such as `dbt duckuments publish`, and an automatic hook would publish on commands people did not mean it to.

### In CI

For a team, the quickest route is `dbt run-operation duckuments.setup_ci`, which writes a ready-made workflow (see [Using dbt-duckuments across a team](06-teams.md)). If you would rather add the step to a job you already have, publish after the build:

```yaml
# .github/workflows/dbt.yml (excerpt)
- run: pip install "dbt-duckdb>=1.9,<2"   # dbt v1 with the DuckDB adapter. dbt OSS and the full dbt also work, see compatibility
- run: dbt deps
- run: dbt build --target prod
- run: dbt run-operation duckuments.publish --target prod --args '{database: duckuments, environment: prod}'
  env:
    MOTHERDUCK_TOKEN: ${{ secrets.MOTHERDUCK_TOKEN }}
```

### What each dbt command captures

| Command | Structure, columns, tests, lineage | Compiled SQL | Notes |
|---|---|---|---|
| `dbt run-operation duckuments.publish` | yes | no | The supported way. Nothing is compiled |
| `publish` called from your own `on-run-end` after `build` or `run` | yes | **yes**, for the nodes that ran | [Advanced](#advanced-compiled-sql-and-run-history) |

Compiled SQL is **kept** between publishes: when a node's checksum has not changed, a publish that cannot see its compiled SQL leaves the stored copy alone. So `dbt run --select one_model` does not wipe the rest.

---
Previous: [Requirements and compatibility](03-compatibility.md) | Next: [Configuration](05-configuration.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
