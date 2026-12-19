# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> Deploying the Dive with Blueprints

[Home](../README.md) > [Docs](00-index.md) > Deploying the Dive with Blueprints

An optional way to deploy the Dive from Git. The files are in [`templates/dive-blueprint/`](../templates/dive-blueprint/).

An optional alternative to importing `dive/duckuments.tsx` by hand. [MotherDuck Blueprints](https://github.com/motherduckdb/motherduck-blueprints) deploys a Dive from a Git repository: a pull request plans a preview, and a merge to `main` updates the real Dive. You also get the database path set in one place, so nobody edits the `REQUIRED_DATABASES` line.

Status: the manifest validates, and `md-blueprints plan` reads it correctly against a real MotherDuck account. A full deploy from GitHub Actions has not been tested.

## Steps

1. Use a Blueprints repository of your own (`md-blueprints init` creates one), or any repository you are happy to add a `motherduck.yml` to.
2. From a checkout of dbt-duckuments, run:

   ```bash
   scripts/scaffold_blueprint.sh path/to/your-repo
   ```

   It adds `dives/duckuments/blueprint.yml` and the Dive as `dives/duckuments/src/dive.tsx`. It also adds a `motherduck.yml` and a deploy workflow if you do not have them. It never overwrites a file.
3. In `dives/duckuments/blueprint.yml`, set the `duckuments_database` variable to the database your dbt projects publish into.
4. Check it, and see what a deploy would do (nothing is written):

   ```bash
   pip install "md-blueprints @ git+https://github.com/motherduckdb/motherduck-blueprints.git@v0.11.2"
   md-blueprints validate
   MOTHERDUCK_TOKEN=... md-blueprints plan --target prod
   ```
5. Add a `MOTHERDUCK_TOKEN` repository secret (read/write, ideally a service account), push to `main`, and the workflow deploys.

## Notes

- Deploy strips the `export const REQUIRED_DATABASES` line from the source and mounts the database from the manifest instead, as the alias `dbt_docs`. Keep the alias.
- The default grant is `organization: true`, so everyone in your organisation can open the Dive. Sharing a Dive does not share its data: they also need read access to the database (see [Sharing it](07-dive.md#sharing-it)).
- Pull requests deploy nothing by default (`deploy: false` on the preview target), so a branch only plans.
- Update the Dive by running `scaffold_blueprint.sh` again from a newer dbt-duckuments checkout and committing the change.

---
Previous: [Limitations and roadmap](14-limitations-and-roadmap.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
