# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="Duckuments logo"/> Getting started

[Home](../README.md) > [Docs](00-index.md) > Getting started

From nothing to your first documented project.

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

   `duckuments` is any database your target can write to, for example a MotherDuck database. Leave `database` out to write to the target database.

3. In MotherDuck, create a Dive from [`dive/duckuments.tsx`](../dive/duckuments.tsx). In the `REQUIRED_DATABASES` line at the top, set `path` to your database (for example `md:duckuments`).

4. Open the Dive and pick your project from the dropdown.

## Installing the package

**From git (works today):**

```yaml
packages:
  - git: "https://github.com/GreyskullAnalytics/dbt-duckuments.git"
    revision: v0.2.0-beta.1      # a release tag; pin one, do not track main
```

**From the dbt package hub** (once the package is listed there):

```yaml
packages:
  - package: GreyskullAnalytics/duckuments
    version: [">=0.2.0-beta.1", "<0.3.0"]
    install-prerelease: true   # needed while the only releases are betas
```

**From a local checkout**, useful when developing:

```yaml
packages:
  - local: ../dbt-duckuments
```

---
Previous: [Docs index](00-index.md) | Next: [How it works](02-how-it-works.md)

<sub>Duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
