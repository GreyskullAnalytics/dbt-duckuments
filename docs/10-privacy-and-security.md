# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> Privacy and security

[Home](../README.md) > [Docs](00-index.md) > Privacy and security

What is stored, and who can see it.


- The package only reads dbt's in-memory `graph` and writes tables. It makes no network calls of its own.
- Descriptions, column names, file paths and (by default) SQL are copied into the database. Treat the database as being as sensitive as your code. Set `include_sql: false` to leave all SQL out.
- Dive and data sharing are separate in MotherDuck, see [Sharing it](07-dive.md#sharing-it). A Dive that you share still only shows people what they can already read.
- A share exposes every dbt-duckuments table to whoever it is granted to (descriptions, column names, file paths and SQL), so grant it only to the people who should read your project's code.
- The team pipeline runs with a service account's read/write token, kept as a GitHub secret. Limit that account to what it needs: the database it owns, and read access to the databases your models are built in.
- Keep your MotherDuck token in an environment variable or CI secret. Never commit it.
- The Dive builds its queries from the project and environment dropdown values and escapes quotes in them.

---
Previous: [How it compares with dbt docs](09-compared-with-dbt-docs.md) | Next: [Troubleshooting](11-troubleshooting.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
