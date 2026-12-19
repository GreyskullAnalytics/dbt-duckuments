# Team setup

On MotherDuck only the account that **owns** a database can write to it, and shares are read-only even inside one
organisation. If two colleagues each publish with their own token, each ends up with a separate `duckuments`
database. dbt-duckuments cannot prevent that by itself, so a team needs one owner.

`dbt run-operation duckuments.setup_ci --args '{database: duckuments, owner: duckuments_svc}'` writes `duckuments-publish.yml` into your repository for you.

## The pattern

1. **One service account owns the database.** An admin creates the account. The first publish from CI creates the database and the share as that account (`duckuments_create_database`, `duckuments_share`). `admin_setup.sql` does the same by hand, if you would rather run it yourself.
2. **Publishing happens in CI with that account's token**, never from laptops. `duckuments-publish.yml` does this.
3. **Everyone else reads through a share.** It is granted to the organisation's `explorer` role (`duckuments_share_role`).
4. **One Dive.** `duckuments-publish.yml` creates or updates it on every run (`duckuments.deploy_dive`). By hand instead: an admin imports `dive/duckuments.tsx` once, points `REQUIRED_DATABASES` at the shared database
   and shares it with the organisation. Sharing a Dive does not share its data, so the share in step 3 is needed too.
5. **A guard.** Set `duckuments_owner` to the service account's username (the scaffold does this). A publish from any other
   account then stops with a clear message instead of creating a second copy.

## Scaffold a project

```bash
scripts/scaffold.sh path/to/your/dbt-project
```

Choose team when asked. It writes the workflow and a copy of the Dive that points at the shared database. Then add the `docs` output from `profiles.yml` in this folder to your profile and set the
`MOTHERDUCK_TOKEN_DUCKUMENTS` repository secret. Repeat for each dbt project; they all publish to the same database,
each into its own project and environment slice.

## Things to know

- The service account needs read access to the databases your models are built in, otherwise column types and row
  counts come back empty (the structure, tests and lineage still publish).
- Compiled SQL is not captured by this pipeline (see the main README, Advanced).
- Keep the token in a CI secret. Do not put it in a file in the repo or paste it into chat.
- This pipeline has been run end to end once, on one MotherDuck organisation. It is still a beta.
