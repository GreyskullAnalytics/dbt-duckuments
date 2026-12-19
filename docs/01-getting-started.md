# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> Getting started

[Home](../README.md) > [Docs](00-index.md) > Getting started

From nothing to your first documented project.

## Quick start for a team (recommended)

One service account owns the database, CI publishes, and everyone else reads. You do this once per repository.

1. **Get a service account token.** In MotherDuck, create a service account and copy its token and username. Add the token to your GitHub repository as a secret called `MOTHERDUCK_TOKEN`. A repository secret or an environment secret both work.
2. **Add the package** to `packages.yml` and run `dbt deps`:

   ```yaml
   packages:
     - git: "https://github.com/GreyskullAnalytics/dbt-duckuments.git"
       revision: v0.2.0-beta.11
   ```

3. **Write the workflow into your repository.** The `.github/workflows` folder must exist. Then run:

   ```bash
   dbt run-operation duckuments.setup_ci --args '{database: duckuments, owner: duckuments_svc}'
   ```

   `owner` is the service account's username. Useful options:

   - `github_environment: <name>` if the token lives on a GitHub environment.
   - `trigger: release` to run only when you publish a GitHub release, instead of on every push to `main`.
   - `project_dir: <folder>` if your dbt project is in a subfolder.
   - `add_package: true` if the project cannot list dbt-duckuments in its own `packages.yml`.
   - `deploy_guide: true` to also publish a MotherDuck Guide that teaches AI agents the tables (optional).

   All of them are explained in [Using dbt-duckuments across a team](06-teams.md).
4. **Commit and push** (and, if you chose `trigger: release`, publish a release; you can also start it by hand from the Actions tab). The workflow installs dbt and publishes your project (it does not run your models). On the first run it creates the `duckuments` database and a read-only share, then creates the Dive, marks it ready, and shares it with your organisation. After that, every run updates them.
5. **Open the Dive** from MotherDuck and pick your project from the dropdown.

The service account needs read access to the databases your models are built in, otherwise column types and row counts come back empty.

## Quick start on your own

Just trying it, with nothing shared. You publish from your own machine into your own database.

1. Add the package to `packages.yml` and run `dbt deps` (as above).
2. Run your project as usual, then publish:

   ```bash
   dbt build
   dbt run-operation duckuments.publish
   ```

   On MotherDuck this writes to a private database called `duckuments_<your account>`. Use `--args '{database: name}'` to choose another.
3. In MotherDuck, create a Dive from [`dive/duckuments.tsx`](../dive/duckuments.tsx). In the `REQUIRED_DATABASES` line at the top, set `path` to your database (for example `md:duckuments_you`). Or run `dbt run-operation duckuments.deploy_dive` to create it for you.
4. Open the Dive and pick your project from the dropdown.

Only you can see this copy. When colleagues want it too, move to the team setup above.

## Installing the package

**From git (works today).** Pin a release tag:

```yaml
packages:
  - git: "https://github.com/GreyskullAnalytics/dbt-duckuments.git"
    revision: v0.2.0-beta.11           # a release tag; pin one, do not track main
```

**From the dbt package hub** (once the package is listed there):

```yaml
packages:
  - package: GreyskullAnalytics/duckuments
    version: [">=0.2.0-beta.11", "<0.3.0"]
    install-prerelease: true   # needed while the only releases are betas
```

**From a local checkout**, useful when developing:

```yaml
packages:
  - local: ../dbt-duckuments
```

---
Previous: [Docs index](00-index.md) | Next: [How it works](02-how-it-works.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
