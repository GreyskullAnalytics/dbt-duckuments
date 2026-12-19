<p align="center"><img src="assets/wordmark.png" width="420" alt="Duckuments: dbt docs, with a quack"/></p>

> **A free, MotherDuck-native documentation tool for dbt by [Greyskull Analytics](https://www.greyskullanalytics.com)**  
> *Data Solutions that make businesses better*

**Duckuments publishes your dbt projects into DuckDB or MotherDuck tables, and gives you a MotherDuck Dive to browse them.** It is two things that work together:

1. **A dbt package.** One command writes your project's models, sources, seeds, snapshots, exposures, columns, tests and lineage into plain tables.
2. **A MotherDuck Dive.** A single-file app that reads those tables and gives you something close to `dbt docs serve`: search, trees, model pages, lineage with dbt selectors, metrics, semantic models and unit tests, a documentation coverage page, and a history of both coverage and your dbt runs.

Many dbt projects and many environments can publish into **one** shared database, so a single Dive documents all of them. And because the documentation is just tables, you can query it with SQL.

> **Beta.** Duckuments is in beta (`0.2.0-beta.1`). It is tested against dbt 1.6 to 1.12 and the dbt 2.0 release candidate on DuckDB, but it has not yet been run end to end against MotherDuck in production, and the table layout may still change before 1.0. Pin a tag, read the [CHANGELOG](CHANGELOG.md) before upgrading, and please [open an issue](../../issues) with anything that breaks.

<p align="center"><a href="docs/07-dive.md"><img src="assets/screenshot-lineage.png" width="760" alt="The Duckuments Dive showing a lineage graph"/></a></p>

---

## Quick start

1. Add the package to `packages.yml` and run `dbt deps`:

   ```yaml
   packages:
     - git: "https://github.com/GreyskullAnalytics/dbt-duckuments.git"
       revision: v0.2.0-beta.1
   ```

2. Run your project as usual, then publish:

   ```bash
   dbt build
   dbt run-operation duckuments.publish --args '{database: duckuments}'
   ```

3. In MotherDuck, create a Dive from [`dive/duckuments.tsx`](dive/duckuments.tsx), with `path` in the `REQUIRED_DATABASES` line set to your database (for example `md:duckuments`).

4. Open the Dive and pick your project from the dropdown.

More detail in [Getting started](docs/01-getting-started.md).

## The wiki

| Section | Read it to |
| --- | --- |
| [Getting started](docs/01-getting-started.md) | Install the package, publish, open the Dive |
| [How it works](docs/02-how-it-works.md) | Why it exists and what a publish does |
| [Requirements and compatibility](docs/03-compatibility.md) | Tested dbt versions, including 2.0 |
| [Publishing](docs/04-publishing.md) | The command, CI, compiled SQL |
| [Configuration](docs/05-configuration.md) | Every setting, many projects, personal or team |
| [Using it across a team](docs/06-teams.md) | One owner, one share, one Dive |
| [The Dive](docs/07-dive.md) | Setup, tour, selector syntax, sharing |
| [Table reference](docs/08-table-reference.md) | Every table and column, plus handy queries |
| [How it compares with dbt docs](docs/09-compared-with-dbt-docs.md) | Feature by feature |
| [Privacy and security](docs/10-privacy-and-security.md) | What is stored and who sees it |
| [Upgrading](docs/11-upgrading.md) | Moving between versions |
| [Troubleshooting](docs/12-troubleshooting.md) | Fix common problems |
| [FAQ](docs/13-faq.md) | Short answers |
| [Limitations and roadmap](docs/14-limitations-and-roadmap.md) | What is missing, what might come |
| [Deploying the Dive with Blueprints](docs/15-blueprints.md) | Optional: deploy the Dive from Git |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). In short: `integration_tests/` holds a small dbt project, `scripts/check_published.py` checks what it publishes, and CI runs both across dbt 1.6 to 1.12 and the 2.0 release candidate.

---

## Support Duckuments

Duckuments is free and always will be. If it saves you time, Greyskull Analytics would really appreciate your support. It helps keep tools like this coming.

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-%23FF694A?style=for-the-badge&logo=buy-me-a-coffee&logoColor=white)](https://buymeacoffee.com/greyskullanalytics)

---

## Get help

- **Issues:** [open an issue](../../issues) for bugs and ideas.
- **Email:** [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com)
- **Website:** [greyskullanalytics.com](https://www.greyskullanalytics.com)

## Licence

Apache License 2.0. See [LICENSE](LICENSE).

## About Greyskull Analytics

<a href="https://www.greyskullanalytics.com"><img src="assets/greyskull-analytics-logo.svg" width="260" alt="Greyskull Analytics"/></a>

[Greyskull Analytics](https://www.greyskullanalytics.com) builds data solutions that make businesses better. Duckuments is a free tool shared with the data community.

*By the Power of Greyskull!*

---

<sub>Duckuments was built in collaboration with AI (Claude by Anthropic).</sub>
