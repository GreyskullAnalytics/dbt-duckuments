# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> Requirements and compatibility

[Home](../README.md) > [Docs](00-index.md) > Requirements and compatibility

What you need, and which versions are tested.


| Requirement | Detail |
|---|---|
| dbt Core | 1.6 to 1.12, and the 2.0 release candidate (see the table below) |
| Adapter | [`dbt-duckdb`](https://github.com/duckdb/dbt-duckdb), for DuckDB files, `md:` MotherDuck databases and DuckLake |
| Dive | A MotherDuck account. Dives read MotherDuck databases only |

A dbt package cannot declare a Python dependency, so the dbt-duckdb requirement is enforced when you run it: `publish` stops with a clear message if the target is not a DuckDB or MotherDuck target. If your project builds in another warehouse, add a `duckdb` output to `profiles.yml` and publish with `--target`.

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
| 2.0.0rc15 | 1.12 | 3.12 | passes, release candidate (see below) |

(Latest patch release of each minor version, as of December 2026. The same matrix is in `.github/workflows/ci.yml`; the results above come from running that procedure locally, not from a CI run.)

### Semantic layer and unit tests

What dbt puts in its `graph` for a package to read differs by version, so dbt-duckuments publishes what it is given:

| dbt | Semantic models, metrics, saved queries | Unit tests |
|---|---|---|
| 1.6, 1.7 | not published (the integration project does not test them) | no |
| 1.8 to 1.11 | published | not in the graph |
| 1.12 | published | published |
| 2.0 | only the new YAML format; the legacy format is ignored by dbt | published |

CI checks each row on a small semantic model, metric, saved query and unit test (`integration_tests/semantic/`).

### dbt 2.0

dbt 2.0 is a rewritten engine and is still a release candidate, so it is tested but reported separately: its CI job does not block merging. `dbt-duckdb` has no 2.0 line yet, so the 1.12 adapter is used. The package needed no changes.

dbt 2.0 is stricter about *your project's* YAML, and that is a change you make in your project, not in dbt-duckuments. The integration project hit two of them, and `scripts/dbt2_yaml.py` rewrites them for the 2.0 test run:

- Generic test arguments such as `to:` and `field:` on a `relationships` test must sit under `arguments:`.
- `loaded_at_field` and `freshness` on a source table must sit under `config:`.

Besides the integration project, the package has been run (build, `docs generate`, `publish`) against the 2.0 build of dbt Labs' `jaffle-shop`, which needs dbt 2.0.

Versions outside the table may work but are not tested. dbt Fusion, as a separate product, is not tested. dbt-duckuments is a MotherDuck tool: it writes to DuckDB and MotherDuck only, and other warehouses are out of scope.

---
Previous: [How it works](02-how-it-works.md) | Next: [Publishing](04-publishing.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
