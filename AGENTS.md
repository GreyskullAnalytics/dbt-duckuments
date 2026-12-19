# Setting up dbt-duckuments (instructions for an AI agent)

dbt-duckuments publishes a dbt project's docs into MotherDuck tables, read by a Dive. You are in someone's dbt repository and they asked you to set it up. Read [docs/01-getting-started.md](docs/01-getting-started.md) for the detail; this file is the order of work and the rules.

## Rules

- Never put a MotherDuck token in a file, a log, a commit or a message. Tokens live in environment variables or GitHub secrets. If you need the person to add a secret, tell them how and wait.
- Ask before: sharing or granting anything in MotherDuck, pushing, opening a PR, tagging or publishing a release. Do not do any of them unprompted.
- There is no automatic hook, and there will not be one. Publishing is only ever the explicit `dbt run-operation duckuments.publish`.
- DuckDB and MotherDuck only.

## 1. Choose the path (ask if unclear)

- **Team** (recommended): a MotherDuck service account owns the database, GitHub Actions publishes, everyone reads a share.
- **On their own**: they publish from their machine into a private database. Skip to step 4.

## 2. Ask for what you cannot find out

- The service account's username (the `owner`).
- The GitHub environment that holds `MOTHERDUCK_TOKEN`, if it is not a repository secret.
- The database the production models are built in (`target_database`), and any project vars that point at production (`dbt_vars`, for example `source_database: raw_prod`). Without them the docs describe the service account's default database, not production.
- Whether CI should run on every push to `main` or only on a published release (`trigger: release`).
- Whether the project can list a package in its own `packages.yml`. If not (for example it is bundled elsewhere), use `add_package: true`.

## 3. Install and write the workflow

Add to `packages.yml` (use the latest release tag from the repository's releases page):

```yaml
packages:
  - git: "https://github.com/GreyskullAnalytics/dbt-duckuments.git"
    revision: <tag>
```

Then run `dbt deps` and, with the `.github/workflows` folder present:

```bash
dbt run-operation duckuments.setup_ci --args '{database: duckuments, owner: <service account>, ref: <tag>, target_database: <db>, dbt_vars: "<vars>", github_environment: <env>, trigger: release, add_package: true, deploy_guide: true}'
```

Leave out any option that does not apply. Show the person the written `.github/workflows/duckuments-publish.yml`. Commit it (and `packages.yml`, unless you used `add_package`) only when they say so. Do not commit `package-lock.yml` or `dbt_packages/`.

## 4. On their own

```bash
dbt build
dbt run-operation duckuments.publish
dbt run-operation duckuments.deploy_dive      # optional: creates the Dive
```

This needs a DuckDB profile (`path: md:` for MotherDuck). It writes to a private database called `duckuments_<account>`.

## 5. Check it worked

After a run, the log should show what was published and, for a team pipeline, the `ATTACH 'md:_share/...' AS duckuments;` line. Colleagues run that once to see the tables. A share can trail a publish by a few minutes. Query `<database>.dbtdocs.project` to confirm the project, environment and `published_at`.

If something fails, check [docs/12-troubleshooting.md](docs/12-troubleshooting.md) before changing anything.
