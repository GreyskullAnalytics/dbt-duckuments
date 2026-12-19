<p align="center"><img src="assets/wordmark.png" width="420" alt="dbt-duckuments: dbt docs, with a quack"/></p>

> **A free, MotherDuck-native documentation tool for dbt by [Greyskull Analytics](https://www.greyskullanalytics.com)**  
> *Data Solutions that make businesses better*

**dbt-duckuments publishes your dbt projects into DuckDB or MotherDuck tables, and gives you a MotherDuck Dive to browse them.** It is two things that work together:

1. **A dbt package.** One command writes your project's models, sources, seeds, snapshots, exposures, columns, tests and lineage into plain tables.
2. **A MotherDuck Dive.** A single-file app that reads those tables and gives you something close to `dbt docs serve`: search, trees, model pages, lineage with dbt selectors, a documentation coverage page, and a history of both coverage and your dbt runs.

Many dbt projects and many environments can publish into **one** shared database, so a single Dive documents all of them. And because the documentation is just tables, you can query it with SQL.

> **Beta.** dbt-duckuments is still in development, so names, table layouts and settings may change between versions. Check the [CHANGELOG](CHANGELOG.md) before you update.

<p align="center"><a href="docs/07-dive.md"><img src="assets/screenshot-lineage.png" width="760" alt="The dbt-duckuments Dive showing a lineage graph"/></a></p>

---

## Quick start (recommended: publish from CI)

A shared setup takes four steps, and CI does the rest: it creates the database, a read-only share and the Dive, then keeps them up to date on every push.

1. **Get a service account token.** In MotherDuck, create a service account and copy its token. Add it to your GitHub repository as a secret called `MOTHERDUCK_TOKEN` (a repository or an environment secret both work).
2. **Add the package** to `packages.yml` and run `dbt deps`:

   ```yaml
   packages:
     - git: "https://github.com/GreyskullAnalytics/dbt-duckuments.git"
       revision: v0.2.0-beta.12
   ```

3. **Write the workflow into your repository.** Make sure `.github/workflows` exists, then run (with the service account's username as `owner`):

   ```bash
   dbt run-operation duckuments.setup_ci --args '{database: duckuments, owner: duckuments_svc}'
   ```

   If your token is stored on a GitHub environment, add `github_environment: <name>` to the arguments. To publish only when you publish a GitHub release, instead of on every push, add `trigger: release`.
4. **Commit and push to `main`.** The workflow publishes your project, creates the `duckuments` database and share on the first run, and creates or updates the Dive. Open it from MotherDuck and pick your project.

Details, other projects and the manual route: [Using dbt-duckuments across a team](docs/06-teams.md).

### Just trying it on your own?

Publish into a database of your own, with no CI and nothing shared:

```bash
dbt build
dbt run-operation duckuments.publish
```

Then create the Dive from [`dive/duckuments.tsx`](dive/duckuments.tsx) with `path` in the `REQUIRED_DATABASES` line set to your database. More in [Getting started](docs/01-getting-started.md).

## The wiki

| Section | Read it to |
| --- | --- |
| [Getting started](docs/01-getting-started.md) | Install the package, publish, open the Dive |
| [How it works](docs/02-how-it-works.md) | Why it exists and what a publish does |
| [Requirements and compatibility](docs/03-compatibility.md) | Tested dbt versions: dbt v1, dbt OSS and the full dbt |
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
| [Guide for AI agents](docs/08-table-reference.md#guide-for-ai-agents) | Optional: teach agents the tables. Agents setting this up for you can read [AGENTS.md](AGENTS.md) |
| [Deploying the Dive with Blueprints](docs/15-blueprints.md) | Optional: deploy the Dive from Git |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). In short: `integration_tests/` holds a small dbt project, `scripts/check_published.py` checks what it publishes, and CI runs both across dbt v1 (1.6 to 1.12), dbt OSS 2.0 and the full dbt 2.0.

---

## Support dbt-duckuments

dbt-duckuments is free and always will be. If it saves you time, Greyskull Analytics would really appreciate your support. It helps keep tools like this coming.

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

[Greyskull Analytics](https://www.greyskullanalytics.com) builds data solutions that make businesses better. dbt-duckuments is a free tool shared with the data community.

*By the Power of Greyskull!*

---

<sub>dbt-duckuments was built in collaboration with AI (Claude by Anthropic).</sub>
