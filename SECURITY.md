# Security

## Reporting a problem

Email [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com) with "dbt-duckuments security" in the subject. Please do not open a public issue for a vulnerability. You will get a reply within a few working days.

## What dbt-duckuments touches

- The package reads dbt's in-memory `graph` and writes tables to the DuckDB or MotherDuck database you point it at. It makes no network calls of its own.
- Descriptions, column names, file paths and, by default, SQL are copied into that database. Set `include_sql: false` to leave SQL out. See [Privacy and security](docs/10-privacy-and-security.md).
- The Dive only reads. It builds its queries from the project and environment dropdown values and escapes quotes in them.
- Never put a MotherDuck token in a file, a log or a commit. Use an environment variable or a CI secret.

## Supported versions

dbt-duckuments is a pre-release. Only the latest release gets fixes.
