# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="Duckuments logo"/> Upgrading

[Home](../README.md) > [Docs](00-index.md) > Upgrading

Moving between versions.


**0.1.x to 0.2.0-beta.1.** Run `publish` once with the new version. The tables are migrated in place: new columns are added, and rows from 0.1 that have no project key are removed during the next publish. Update the Dive to the 0.2.0 file, and change `DB_PATH` (0.1) to the `path` inside `REQUIRED_DATABASES`.

**Default schema.** The default schema is `dbtdocs`. Before the first beta tag it was `duckuments`. If you published with an earlier build, rename it once (`ALTER SCHEMA duckuments RENAME TO dbtdocs;`), or keep the old name by setting `duckuments_schema: duckuments` in your project and in the Dive's `SCHEMA`.

Adding a column in a future release is non-breaking. The package adds missing columns on the next publish.

---
Previous: [Privacy and security](11-privacy-and-security.md) | Next: [Troubleshooting](13-troubleshooting.md)

<sub>Duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
