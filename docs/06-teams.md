# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="Duckuments logo"/> Using Duckuments across a team

[Home](../README.md) > [Docs](00-index.md) > Using Duckuments across a team

One owner, one share, one Dive.


On MotherDuck only the account that **owns** a database can write to it, and shares are read-only even inside one organisation. If colleagues each publish with their own token, each ends up with their own `duckuments` database, and the Dive shows only one person's projects. Duckuments cannot prevent that on its own, so a team needs one owner:

1. An admin creates a **service account** and, as that account, creates the `duckuments` database (ownership cannot be transferred later).
2. Every project publishes from **CI** with that account's token, not from laptops.
3. Everyone else reads through a **share** granted to the organisation.
4. The Dive is imported **once** and shared, together with that database.
5. Set `duckuments_owner` to the service account's username and a publish from any other account stops with a clear message. Publishing into a share is also refused.

A template covers all of this: `templates/team-setup/` holds the admin SQL, a profile snippet and a GitHub Actions workflow, and `scripts/scaffold.sh [dbt-project]` copies the workflow into a project. Read `templates/team-setup/README.md` first. This pipeline has not yet been run against a real MotherDuck organisation.

---
Previous: [Configuration](05-configuration.md) | Next: [The Dive](07-dive.md)

<sub>Duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
