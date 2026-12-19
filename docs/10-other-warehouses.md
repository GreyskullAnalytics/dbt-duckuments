# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="Duckuments logo"/> Warehouses other than DuckDB

[Home](../README.md) > [Docs](00-index.md) > Warehouses other than DuckDB

Publishing a Snowflake or BigQuery project.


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
      path: "md:duckuments"
```

```bash
dbt run-operation duckuments.publish --target docs
```

dbt parses the project against that target, so database and schema names in the docs reflect the `docs` target, and column types fall back to the types you declared in YAML because the real tables are not in DuckDB. **This is untested against non-DuckDB warehouses.** If you try it, please open an issue with what you found.

---
Previous: [How it compares with dbt docs](09-compared-with-dbt-docs.md) | Next: [Privacy and security](11-privacy-and-security.md)

<sub>Duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
