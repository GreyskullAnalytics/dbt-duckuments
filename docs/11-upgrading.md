# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> Upgrading

[Home](../README.md) > [Docs](00-index.md) > Upgrading

Moving between versions.


To pick up a new version in CI, change the tag in `packages.yml` (or `package-revision`) and in the workflow's `uses:` line, or run `setup_ci` again with `overwrite: true`. Re-running the pipeline updates the Dive.

Adding a column in a future release is non-breaking. The package adds missing columns on the next publish.

---
Previous: [Privacy and security](10-privacy-and-security.md) | Next: [Troubleshooting](12-troubleshooting.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
