# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> Using dbt-duckuments across a team

[Home](../README.md) > [Docs](00-index.md) > Using dbt-duckuments across a team

One owner, one share, one Dive.


On MotherDuck only the account that **owns** a database can write to it, and shares are read-only even inside one organisation. If colleagues each publish with their own token, each ends up with their own `duckuments` database, and the Dive shows only one person's projects. dbt-duckuments cannot prevent that on its own, so a team needs one owner:

1. An admin creates a **service account**. Its first publish creates the `duckuments` database and the read-only share, so nobody has to run setup SQL by hand (ownership cannot be transferred later, which is why the service account must be the one to create it).
2. Every project publishes from **CI** with that account's token, not from laptops.
3. Everyone else reads through a **share** granted to the organisation (`duckuments_share` and `duckuments_share_role` create and grant it).
4. The Dive is created or updated by the same pipeline (`dbt run-operation duckuments.deploy_dive`, from the copy that ships in the package) marked ready, and granted to the organisation. It reads the share, not the database, because only the owner can open the database itself.
5. Optional: the pipeline can also publish a MotherDuck **Guide** that teaches AI agents what the tables mean (`deploy-guide: true` in the workflow, or `deploy_guide: true` in `setup_ci`). Guides are readable by the organisation by default (`guide-access`), and an agent still needs the share attached to query it. See the [table reference](08-table-reference.md#guide-for-ai-agents).
6. Set `duckuments_owner` to the service account's username and a publish from any other account stops with a clear message. Publishing into a share is also refused.

A share updates automatically, but not instantly: what colleagues see can trail a publish by a few minutes. If the Dive looks out of date straight after a run, reload it a little later.

## Set it up

You need a MotherDuck service account and a GitHub repository with your dbt project.

1. **Create the service account** in MotherDuck and copy its username and token.
2. **Add the token to GitHub** as a secret called `MOTHERDUCK_TOKEN`, on the repository or on an environment.
3. **Add the package** to `packages.yml` (pin a release tag) and run `dbt deps`.
4. **Write the workflow:**

   ```bash
   mkdir -p .github/workflows
   dbt run-operation duckuments.setup_ci --args '{database: duckuments, owner: duckuments_svc}'
   ```

   It writes `.github/workflows/duckuments-publish.yml`, a short file that calls the reusable workflow in this repository. It never overwrites an existing file unless you pass `overwrite: true`.
5. **Commit and push to `main`.** From then on every push installs dbt, publishes, creates the database and share on the first run, and creates or updates the Dive. With `trigger: release` it runs when you publish a GitHub release instead. You can always start it from the Actions tab.

Options for `setup_ci`:

| Argument | Use it when |
| --- | --- |
| `trigger: release` | you want it to run only when a GitHub release is published, not on every push to `main`. You can always start it by hand too |
| `add_package: true` | the project cannot list dbt-duckuments in its own `packages.yml` (for example it is bundled into something else). CI adds the package for the run only, at the version in `ref`, and nothing is committed |
| `target_database: <db>` and `dbt_vars: '<name>: <value>'` | your project builds into a database or reads from places chosen by a profile or vars. The pipeline uses its own connection, so tell it which database your models are in (for example `analytics_prod`) and set the vars that point at production (for example `source_database: raw_prod`). Without them the published models and sources can come from the wrong database |
| `github_environment: <name>` | the token is an environment secret. The branch must be allowed by that environment's rules |
| `project_dir` and `repo_root` | your dbt project is in a subfolder of the repository |
| `ref` | you want to pin the reusable workflow to a tag instead of `main` |
| `overwrite: true` | you want to regenerate the file |

Each further dbt project in your organisation repeats steps 3 to 5 with the same `database` and `owner`. They publish into the same database, each in its own slice, and the same Dive shows all of them.

## Doing parts by hand

You can create the database, share and Dive yourself instead of letting the pipeline do it. The SQL is in [Sharing it](07-dive.md#sharing-it). Whatever you do, one account must own the database, and `duckuments_owner` stops anyone else publishing.

The pipeline has been run end to end once, on one MotherDuck organisation. It is a pre-release, so tell us what you find.

---
Previous: [Configuration](05-configuration.md) | Next: [The Dive](07-dive.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
