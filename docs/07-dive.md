# <img src="../assets/logo.svg" width="40" height="40" align="absmiddle" alt="dbt-duckuments logo"/> The Dive

[Home](../README.md) > [Docs](00-index.md) > The Dive

Set it up, take a tour, use selectors, share it, remix it.


### Setting it up

**The quick way.** Run this from your dbt project, after `dbt deps`, with the same MotherDuck account that owns the database:

```bash
dbt run-operation duckuments.deploy_dive --args '{database: duckuments, grant: explorer}'
```

It creates the Dive from the copy that ships in the package (or updates it, if it is already there) and marks it `ready` (`status: draft` leaves it as a draft). With `duckuments_share` set it points the Dive at that share, which is what lets other people open it; otherwise it reads the database itself, which only its owner can open. With `grant: explorer` (a role, ideally the one your share is granted to), everyone with that role can open it. `grant: organization` also works, but MotherDuck then warns "Unshared databases" unless the share is organisation-wide too. Leave `grant` out to keep it to yourself. Re-run it after a package upgrade to get the newer Dive. Sharing a Dive does not share its data, so people also need read access to the database (`duckuments_share` in [Teams](06-teams.md) creates that).

**By hand instead:**

1. Open [`dive/duckuments.tsx`](../dive/duckuments.tsx).
2. Change the `path` in this line to your database. Keep the alias:

   ```ts
   export const REQUIRED_DATABASES = [{ type: 'database', path: 'md:duckuments', alias: 'dbt_docs' }];
   ```
3. If you changed `duckuments_schema`, change `SCHEMA` below it to match.
4. Save it as a Dive in MotherDuck.

The Dive only ever reads. It does not write to your database.

### A tour

![A model page](../assets/screenshot-model.png)

The screenshots below show dbt Labs' [jaffle-shop](https://github.com/dbt-labs/jaffle-shop), published with dbt-duckuments.

**Overview**

![The Overview tab](../assets/screenshot-overview.png)

**Explore**

![The Explore tab](../assets/screenshot-explore.png)

**Tree**

![The Tree tab](../assets/screenshot-tree.png)

**Lineage**

![The Lineage tab](../assets/screenshot-lineage.png)

**Coverage**

![The Coverage tab](../assets/screenshot-coverage.png)

**History**

![The History tab](../assets/screenshot-history.png)

**Metrics and unit tests**

![A metric page](../assets/screenshot-metric.png)

![A unit test page](../assets/screenshot-unit-test.png)

**Dark mode**

![The Lineage tab in dark mode](../assets/screenshot-lineage-dark.png)

| Tab | What it gives you |
|---|---|
| **Overview** | Your project overview (Markdown from `duckuments_overview`), counts by resource type, packages, schemas, dbt version, when it was published |
| **Explore** | Search across names, descriptions, columns, tags **and SQL**. Filter by type, package and tag. Sort by rows, columns, documentation or tests. Shows where each result matched |
| **Tree** | The project tree (package, folder, node) or the database tree (database, schema, relation) |
| **Lineage** | A layered graph driven by [dbt selectors](#selector-syntax), with exclusions and resource type filters. Click to focus, double-click to open |
| **Coverage** | Share of columns described, models without tests or descriptions, sources without freshness, and the biggest documentation gaps |
| **History** | Documentation coverage over time, one point per publish, and (if you store run results) recent dbt runs with pass, fail and timing, plus the slowest nodes of the latest run |
| **Node page** | Description (rendered Markdown), details, freshness, depends on and referenced by, columns with types and tests, test configuration, meta and config, source and compiled SQL. Semantic models, metrics, saved queries and unit tests have pages too, showing their definition (a unit test shows its given and expected rows). They are hidden from the lineage graph, the Tree and the Explore "all" list until you switch them on. A **Back** button on a node page returns you to where you came from |

The header has a **project** dropdown, an **environment** dropdown (when a project has more than one) and a light and dark switch.

### Selector syntax

The lineage box accepts the common dbt selection syntax:

| Selector | Selects |
|---|---|
| `fct_orders` | That node |
| `+fct_orders` | It and everything upstream |
| `fct_orders+` | It and everything downstream |
| `+fct_orders+` | Both directions |
| `2+fct_orders+1` | Two levels upstream, one downstream |
| `tag:finance` | Nodes with that tag |
| `resource_type:source` | By resource type |
| `package:my_package` | By package |
| `path:models/marts` | By folder |
| `schema:gold` | By schema |
| `config.materialized:table` | By materialization |
| `source:raw_data` | Sources from a source name |
| `stg_*` | Name wildcards |
| `a b` | Union (space) |
| `tag:core,resource_type:model` | Intersection (comma) |

The exclude box takes the same syntax. The `@` operator, `state:`, `result:` and `exposure:` methods are not supported.

### Sharing it

Sharing a Dive does **not** share the data it reads. To let teammates use the Dive you need both:

1. Share the Dive from the Share dialog in MotherDuck.
2. Share the database it reads, for example (the pipeline and `deploy_dive` do this for you, and point the Dive at the share):

   ```sql
   CREATE SHARE duckuments_share FROM duckuments (ACCESS RESTRICTED, VISIBILITY DISCOVERABLE, UPDATE AUTOMATIC);
   GRANT READ ON SHARE duckuments_share TO ROLE explorer;
   ```

   Only the share's owner can run the `GRANT`. MotherDuck also has a `share_dive_data` tool that shares the databases a Dive queries with the Dive's viewers. See MotherDuck's [Dives guide](https://motherduck.com/docs/key-tasks/dives/) and [CREATE SHARE](https://motherduck.com/docs/sql-reference/motherduck-sql-reference/create-share/) pages for current options.

**What colleagues see the first time.** MotherDuck may show an "Unshared databases" dialog for `dbt_docs` when someone opens a Dive that is owned by a service account and reads a share. Choose **Proceed anyway**: the Dive loads and reads the share. If it then shows "Could not read the dbt-duckuments tables", the grants are wrong, see [Troubleshooting](11-troubleshooting.md).

**Querying the tables yourself.** The Dive attaches the share for its own use, so the database does not appear in your navigation pane. To query it with SQL (see the [table reference](08-table-reference.md)), attach the share once. Find its URL (the publish log prints the `ATTACH` command too), then attach it:

```sql
SELECT name, url FROM md_information_schema.shared_with_me;
ATTACH 'md:_share/duckuments_share/<uuid>' AS duckuments;
SELECT * FROM duckuments.dbtdocs.nodes LIMIT 10;
```

In the MotherDuck app it is also listed under Settings, Data, Shares, in "Shared with me". The attachment is saved in your workspace, so you do this once. The share is read-only.

### Remix it with your own brand

The Dive is yours to restyle. In MotherDuck, open its menu and choose **Remix this Dive…**, then describe what you want, for example:

> Restyle this Dive with our brand guidelines: primary colour #0B3D91, accent #F2A900, Inter for headings and body, rounded corners, and our name in the header and footer instead of dbt-duckuments. Keep every query, tab and filter as it is.

Paste your actual brand guidelines in if you have them. An agent saves the result as a new Dive and leaves the original alone. The same dialog can hand the prompt to Claude or ChatGPT instead. See MotherDuck's [Dives guide](https://motherduck.com/docs/key-tasks/dives/).

- The remix starts private. Share it from its Share dialog. Viewers still need access to the data it reads (see [Sharing it](#sharing-it)).
- Give it its own title. `deploy_dive` finds its Dive by title, so a remix with the same title, owned by the deploying account, could be overwritten.
- A remix does not pick up package upgrades. After one, remix the new Dive with the same prompt.

---
Previous: [Using dbt-duckuments across a team](06-teams.md) | Next: [Table reference](08-table-reference.md)

<sub>dbt-duckuments is a free tool by [Greyskull Analytics](https://www.greyskullanalytics.com). Questions: [support@greyskullanalytics.com](mailto:support@greyskullanalytics.com).</sub>
