# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> How it compares with dbt docs

[Home](../README.md) > [Docs](00-index.md) > How it compares with dbt docs

Feature by feature, including what is missing.


The aim is to give you what `dbt docs serve` gives you. Where it cannot, this table says so.

| dbt docs feature | dbt-duckuments | Notes |
|---|---|---|
| Project overview page | Partly | Set the `duckuments_overview` var. dbt does not let a package read the `__overview__` docs block |
| Project tree and database tree | Yes | **Tree** tab |
| Search | Yes | Names, descriptions, columns, tags and SQL |
| Model, seed, snapshot, analysis pages | Yes | Details, description, columns, tests, depends on, referenced by, code |
| Markdown descriptions and `{{ doc() }}` blocks | Yes | Rendered by dbt before publishing; the Dive renders Markdown |
| Column types and descriptions | Yes | Types come from the live database |
| Tests on each column | Yes | Plus a test table with severity and configuration |
| Source pages, loader, freshness thresholds | Yes | |
| Exposures with owner, maturity, URL | Yes | |
| Tags, meta, config | Yes | |
| Compiled code tab | Yes | Only with the advanced setup, see [above](04-publishing.md#what-each-dbt-command-captures) |
| Lineage graph with `--select` and `--exclude` | Yes | Common selectors only |
| Filter lineage by resource type and package | Yes | Type buttons, `package:` selector |
| Catalog stats (row counts) | Partly | Estimated or exact rows. No size on disk or last modified |
| Contracts, access, groups, model versions | Partly | Shown as details. Constraints are not shown |
| Macros pages | No | dbt does not expose macros to Jinja in a package |
| Metrics, semantic models, saved queries | Yes | Optional extras, if your project has them. Pages with their definition, hidden from the lineage graph by default |
| Unit tests | Yes | Pages with the given and expected rows |
| Works without a database | No | The Dive reads MotherDuck |
| **Several projects in one place** | **Yes** | Not possible with dbt docs |
| **Several environments** | **Yes** | |
| **Documentation coverage page** | **Yes** | |
| **Coverage and run history over time** | **Yes** | History tab |
| **Query your docs with SQL** | **Yes** | They are plain tables |

---
Previous: [Table reference](08-table-reference.md) | Next: [Privacy and security](10-privacy-and-security.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
