# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="Duckuments logo"/> Using Duckuments across a team

[Home](../README.md) > [Docs](00-index.md) > Using Duckuments across a team

One owner, one share, one Dive.


On MotherDuck only the account that **owns** a database can write to it, and shares are read-only even inside one organisation. If colleagues each publish with their own token, each ends up with their own `duckuments` database, and the Dive shows only one person's projects. Duckuments cannot prevent that on its own, so a team needs one owner:

1. An admin creates a **service account**. Its first publish creates the `duckuments` database and the read-only share, so nobody has to run setup SQL by hand (ownership cannot be transferred later, which is why the service account must be the one to create it).
2. Every project publishes from **CI** with that account's token, not from laptops.
3. Everyone else reads through a **share** granted to the organisation (`duckuments_share` and `duckuments_share_role` create and grant it).
4. The Dive is created or updated by the same pipeline (`dbt run-operation duckuments.deploy_dive`, from the copy that ships in the package) and granted to the organisation, next to that database's share.
5. Set `duckuments_owner` to the service account's username and a publish from any other account stops with a clear message. Publishing into a share is also refused.

The shortest route needs only the package and one command. It writes a short workflow file into your repository, which calls the reusable workflow in this one:

```bash
dbt run-operation duckuments.setup_ci --args '{database: duckuments, owner: duckuments_svc}'
```

Commit that file and add a `MOTHERDUCK_TOKEN` secret for the service account. If you keep it on a GitHub environment rather than the repository, add `github_environment: <name>` to the command. From then on every push to `main` installs dbt, publishes, creates the database and share on the first run, and creates or updates the Dive. If your dbt project is in a subfolder, add `repo_root` and `project_dir` (see the macro's header in `macros/setup_ci.sql`). The `.github/workflows` folder must exist; the command never overwrites a file unless you pass `overwrite: true`.

The older, manual template also exists: `templates/team-setup/` holds the admin SQL, a profile snippet and a GitHub Actions workflow, and `scripts/scaffold.sh [dbt-project]` copies the workflow into a project. Read `templates/team-setup/README.md` first. This pipeline has not yet been run against a real MotherDuck organisation.

---
Previous: [Configuration](05-configuration.md) | Next: [The Dive](07-dive.md)

<sub>Duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
