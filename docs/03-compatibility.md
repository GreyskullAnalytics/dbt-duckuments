# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> Requirements and compatibility

[Home](../README.md) > [Docs](00-index.md) > Requirements and compatibility

What you need, and which versions are tested.


| Requirement | Detail |
|---|---|
| dbt | dbt v1 (the Python engine, dbt Core 1.6 to 1.12), dbt OSS 2.0, or the full dbt 2.0 (see below) |
| Adapter | DuckDB. With dbt v1 that is [`dbt-duckdb`](https://github.com/duckdb/dbt-duckdb); dbt OSS and the full dbt have DuckDB built in. It covers DuckDB files, `md:` MotherDuck databases and DuckLake |
| Dive | A MotherDuck account. Dives read MotherDuck databases only |

A dbt package cannot declare a Python dependency, so the DuckDB requirement is enforced when you run it: `publish` stops with a clear message if the target is not a DuckDB or MotherDuck target. If your project builds in another warehouse, add a `duckdb` output to `profiles.yml` and publish with `--target`.

**Tested versions.** CI runs the integration project (build, partial run, `docs generate`, `run-operation`) on each of these:

| dbt | Adapter | Python | Result |
|---|---|---|---|
| dbt v1: 1.6 | dbt-duckdb 1.6 | 3.11 | passes |
| 1.7 | dbt-duckdb 1.7 | 3.11 | passes |
| 1.8 | dbt-duckdb 1.8 | 3.11 | passes |
| 1.9 | dbt-duckdb 1.9 | 3.12 | passes |
| 1.10 | dbt-duckdb 1.10 | 3.12 | passes |
| 1.11 | dbt-duckdb 1.11 | 3.12 | passes |
| 1.12 | dbt-duckdb 1.12 | 3.12 | passes |
| dbt OSS 2.0 (`dbt-oss` 2.0.15) | built in | 3.12 | passes (see below) |
| the full dbt 2.0 (`dbt` 2.0.20, formerly Fusion) | built in | 3.12 | passes (see below) |

(Latest patch release of each, as of December 2026. The same matrix is in `.github/workflows/ci.yml`, and it has also been run locally with `scripts/matrix.sh`.)

### Semantic layer and unit tests

What dbt puts in its `graph` for a package to read differs by version, so dbt-duckuments publishes what it is given:

| dbt | Semantic models, metrics, saved queries | Unit tests |
|---|---|---|
| 1.6, 1.7 | not published (the integration project does not test them) | no |
| 1.8 to 1.11 | published | not in the graph |
| 1.12 | published | published |
| dbt OSS 2.0 and the full dbt 2.0 | only the new YAML format; the legacy format is ignored by dbt | published |

CI checks each row on a small semantic model, metric, saved query and unit test (`integration_tests/semantic/`).

### dbt OSS and the full dbt (2.0)

dbt Labs renamed its products in September 2026. The old Python engine is now called dbt v1 (dbt Core 1.x). **dbt Core v2 is now dbt OSS**, the Apache-licensed version, installed as `dbt-oss`. **The engine that used to be Fusion is now just dbt**, installed as `pip install dbt`. Both have DuckDB built in, so you do not install `dbt-duckdb` for them, and neither needs a package change. See dbt's [naming post](https://docs.getdbt.com/blog/comparing-dbt-and-dbt-oss).

Both are tested, but reported separately: their CI jobs do not block merging, because they are new and still moving. They run the same integration project and check the same tables.

One thing to know: from 2 February 2027 an unpinned `pip install dbt-core` installs dbt OSS instead of dbt v1, according to dbt's [namespace migration](https://docs.getdbt.com/docs/dbt/dbt-namespace-migration) page. If you want to stay on dbt v1 with `dbt-duckdb`, pin `dbt-core<2` or install `dbt-duckdb>=1.9,<2` as the examples here do.

dbt 2.0 is stricter about *your project's* YAML, and that is a change you make in your project, not in dbt-duckuments. The integration project hit two of them, and `scripts/dbt2_yaml.py` rewrites them for the 2.0 test runs:

- Generic test arguments such as `to:` and `field:` on a `relationships` test must sit under `arguments:`.
- `loaded_at_field` and `freshness` on a source table must sit under `config:`.

Besides the integration project, the package has been run (build, `docs generate`, `publish`) against the 2.0 build of dbt Labs' `jaffle-shop`, which needs dbt 2.0. That run used the earlier release candidate of dbt Core v2.

Versions outside the table may work but are not tested. dbt-duckuments is a MotherDuck tool: it writes to DuckDB and MotherDuck only, and other warehouses are out of scope.

---
Previous: [How it works](02-how-it-works.md) | Next: [Publishing](04-publishing.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
