# Contributing

Bug reports, ideas and pull requests are welcome.

## Layout

- `macros/` is the package. `publish.sql` does the work, `tables.sql` defines the tables.
- `dive/duckuments.tsx` is the Dive, a single React file.
- `integration_tests/` is a small dbt project used by CI.
- `scripts/check_published.py` checks what the integration project published.

## Run the integration tests

```bash
pip install dbt-core dbt-duckdb duckdb
cd integration_tests
export DBT_SEND_ANONYMOUS_USAGE_STATS=false DUCKUMENTS_DB=$PWD/test.duckdb DUCKUMENTS_SHARED=$PWD/shared.duckdb
dbt deps && dbt build
dbt run-operation duckuments.publish --args '{database: shared}'
python ../scripts/check_published.py test.duckdb shared.duckdb
```

CI runs the same steps for dbt 1.6 to 1.12, plus dbt OSS 2.0 and the full dbt 2.0. If you change a macro, run it against at least the oldest and newest version.

## Changing the tables

Add the column to `macros/tables.sql` and fill it in `publish.sql`. Existing installs get the new column automatically on the next publish. Never rename or drop a column in a minor version.

## Changing the Dive

The Dive may only import `react`, `@motherduck/react-sql-query`, `recharts`, `d3` and `lucide-react`. Queries are read-only and must use three-part, double-quoted table names. Keep the file self-contained.
