# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> Troubleshooting

[Home](../README.md) > [Docs](00-index.md) > Troubleshooting

Fix common problems.


**`duckuments writes to DuckDB or MotherDuck ... target is type ...`**
Your target is another warehouse. dbt-duckuments only writes to DuckDB and MotherDuck. Add a `duckdb` output to `profiles.yml` and run with `--target <that output>`.

**The Dive says it could not read the dbt-duckuments tables.**
Check that `path` in `REQUIRED_DATABASES` is the database you published to, that `SCHEMA` matches `duckuments_schema`, and that you have run `publish` at least once.

**MotherDuck warns "Unshared databases" when opening the Dive.**
The Dive reads the database instead of a share, so only its owner can open it properly. The Dive and its share must reach the same people: grant both to the same role (the CI workflow uses `share-role`, `explorer` by default, for both). Run `deploy_dive` with `duckuments_share` set (the CI workflow does this), and check the share is granted to the role your colleagues have (`SHOW GRANTS ON SHARE <name>`).

**MotherDuck shows an "Unshared databases" dialog for `dbt_docs`.**
Seen when a Dive owned by a service account reads a share. Choose **Proceed anyway**; if the Dive then loads, nothing is wrong. If it shows "Could not read the dbt-duckuments tables" instead, check the share grants as described below.

**I cannot see the database in my navigation pane.**
Shares are not attached for you. Attach it once with `ATTACH 'md:_share/<name>/<uuid>' AS duckuments;` (the URL is in `md_information_schema.shared_with_me`). See [Querying the tables yourself](07-dive.md#sharing-it).

**The Dive shows the previous publish.**
A share trails the database by a few minutes. Wait and reload. If it is still old, check that the workflow run succeeded.

**The lineage or databases shown are the wrong environment (for example dev instead of prod).**
The pipeline builds its own profile, so it does not see your project's profile or environment variables. Set `target_database` and `dbt_vars` in `setup_ci` (inputs `target-database` and `dbt-vars` in the workflow) to the production database and the vars your project uses, then run it again.

**The CI workflow does not run, or waits for approval.**
If the token is an environment secret, the environment's rules must allow the branch or tag the run uses. A release uses the release tag.

**The Dive shows "Nothing published yet".**
The `project` table is empty. Run `dbt run-operation duckuments.publish`.

**Column types are empty or missing.**
Types come from `duckdb_columns()` for the relation named in the node. If you publish before the models exist, or publish from a different database than the one dbt built in, there is nothing to read, and you get the declared types only. Build first.

**Compiled SQL is empty.**
`run-operation` does not compile. See [Advanced](04-publishing.md#advanced-compiled-sql-and-run-history).

**`Could not set lock on file`.**
DuckDB files allow one writer. Close the other process that has the file open, or publish to MotherDuck.

**My model count is higher than I expected.**
Installed packages are included. Use the package filter on the Explore tab, or `package:my_project` in the lineage selector.

---
Previous: [Privacy and security](10-privacy-and-security.md) | Next: [FAQ](12-faq.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
