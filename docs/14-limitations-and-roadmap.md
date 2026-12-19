# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> Limitations and roadmap

[Home](../README.md) > [Docs](00-index.md) > Limitations and roadmap

What it cannot do yet, and what might come.


Known limits:

- Dives can only read MotherDuck, so the documentation has to be there. dbt-duckuments writes to DuckDB and MotherDuck only.
- No macros page, because dbt does not expose macros to a package.
- Large projects: the lineage graph draws up to 150 nodes at a time. Use a selector.
- Compiled SQL and run history need an `on-run-end` of your own. dbt-duckuments installs no hook.
- Selector support is a subset of dbt's.
- The team pipeline has been run end to end on one MotherDuck organisation. DuckLake as the destination for the dbt-duckuments tables is untested (documenting a project built in DuckLake works).
- A share trails a publish by a few minutes.
- Only tested against the dbt and dbt-duckdb versions listed in [Requirements and compatibility](03-compatibility.md).

Ideas for later:

- A Python wrapper CLI, if people want a single command.
- Comparing two publishes of a project, to show what changed in the docs.

---
Previous: [FAQ](13-faq.md) | Next: [Deploying the Dive with Blueprints](15-blueprints.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
