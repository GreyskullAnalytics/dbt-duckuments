# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="Duckuments logo"/> Limitations and roadmap

[Home](../README.md) > [Docs](00-index.md) > Limitations and roadmap

What it cannot do yet, and what might come.


Known limits:

- Dives can only read MotherDuck, so the documentation has to be there.
- No macros, metrics, semantic models, saved queries or unit tests yet.
- Large projects: the lineage graph draws up to 150 nodes at a time. Use a selector.
- Compiled SQL needs the advanced `on-run-end` setup.
- Selector support is a subset of dbt's.
- Only tested against the dbt and dbt-duckdb versions listed above.

Ideas for later:

- Show `run_results` in the Dive (pass and fail history, timings).
- Metrics, semantic models and saved queries.
- A loader for `manifest.json` and `catalog.json`, so projects on other warehouses can publish without a DuckDB target.
- Documentation history across publishes.
- A Python wrapper CLI, if people want a single command.

---
Previous: [FAQ](14-faq.md)

<sub>Duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
