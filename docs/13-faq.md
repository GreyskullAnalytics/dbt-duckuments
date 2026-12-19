# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> FAQ

[Home](../README.md) > [Docs](00-index.md) > FAQ

Short answers.


**Can I use this without a MotherDuck account?**
The tables work in any DuckDB, and you can query them there. The Dive needs MotherDuck.

**Does it replace dbt docs?**
It covers most of what dbt docs shows, and adds multi-project and SQL access. See [the comparison](09-compared-with-dbt-docs.md). Keep dbt docs if you need macro pages.

**Do I need a service account?**
Only to share it. On your own, publish with your own account into your own database. For a team, one service account should own the database and publish from CI, because on MotherDuck only the owner can write to a database. See [Using dbt-duckuments across a team](06-teams.md).

**Does publishing slow my runs down?**
A publish runs a handful of queries plus batched inserts. On the test projects (under 20 nodes) it takes well under a second, and the cost grows with node count, so measure it on yours. `duckuments_row_counts: exact` is the setting most likely to be slow, because it counts every table.

**Does it work with DuckLake?**
Two different things. Documenting a project whose models live in DuckLake works: column types and row estimates came through when a real project built into DuckLake databases on MotherDuck was published. Using DuckLake as the *destination*, that is, pointing `database` at a DuckLake database so the dbt-duckuments tables themselves live there, is not tested. dbt-duckuments only uses plain tables, inserts, updates, deletes and `alter table ... add column`, with no indexes or constraints, so it should work, but treat it as unverified. By default it writes to a normal DuckDB or MotherDuck database.

**What happens when I delete a model?**
The next publish of that project and environment removes it. Nothing else changes.

**Can I keep history of what the docs looked like?**
Only the numbers. Each publish appends one row to `history` (counts and documentation coverage), and the History tab draws it as a trend. The docs themselves are replaced on each publish.

**Why is the package called `duckuments`?**
It is a duck, and it is documentation. We did not try very hard.

---
Previous: [Troubleshooting](12-troubleshooting.md) | Next: [Limitations and roadmap](14-limitations-and-roadmap.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
