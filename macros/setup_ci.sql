{#
  Writes the GitHub Actions workflow that publishes this project and deploys the Dive into the repository, so you do not copy it by hand.

    dbt run-operation duckuments.setup_ci --args '{database: duckuments, owner: duckuments_svc}'

  Arguments:
    database      the shared MotherDuck database the dbt-duckuments tables live in (created on the first run)
    owner         username of the MotherDuck account that owns it, normally a service account
    repo_root     the repository root, relative to where dbt runs   (default ".")
    project_dir   the dbt project folder, relative to the repository root   (default ".")
    ref           the dbt-duckuments version the workflow calls: a tag such as v0.2.0-beta.11, or a branch   (default "main")
    trigger       when it runs: "push" (every push to main) or "release" (when a GitHub release is published). You can always start it by hand   (default "push")
    add_package   add dbt-duckuments to the project in CI only (at the version in ref), for a project that cannot list it in its own packages.yml, for example one whose packages.yml is bundled elsewhere   (default false)
    target_database  the database your models are built in, for example analytics_prod, so published models and column types come from it   (default none: the account's default database)
    dbt_vars      project vars that point at production, as the inside of a YAML mapping, for example 'source_database: raw_prod'   (default none)
    github_environment  the GitHub environment that holds MOTHERDUCK_TOKEN, if the secret is not a repository secret   (default none)
    deploy_guide  also publish the MotherDuck Guide that teaches AI agents the tables, readable by the organisation   (default false)
    overwrite     replace the file if it already exists   (default false)
    package_path  where this package is installed   (default dbt_packages/duckuments)

  It writes <repo_root>/.github/workflows/duckuments-publish.yml. The folder .github/workflows must exist.
  Then add a MOTHERDUCK_TOKEN secret (repository or environment): a read/write token for the account named as owner. It never runs by itself.
#}
{% macro setup_ci(database, owner, repo_root='.', project_dir='.', ref='main', trigger='push', add_package=false, target_database='', dbt_vars='', github_environment='', deploy_guide=false, overwrite=false, package_path='dbt_packages/duckuments') %}
  {% if not execute %}{{ return('') }}{% endif %}
  {% if not database or not owner %}
    {% do exceptions.raise_compiler_error("duckuments.setup_ci needs a database and an owner, for example --args '{database: duckuments, owner: duckuments_svc}'.") %}
  {% endif %}
  {% if trigger not in ['push', 'release'] %}
    {% do exceptions.raise_compiler_error("duckuments.setup_ci: trigger must be 'push' or 'release', not '" ~ trigger ~ "'.") %}
  {% endif %}
  {% set q = duckuments.duckuments__q %}
  {% set dest = repo_root ~ '/.github/workflows/duckuments-publish.yml' %}
  {% set tpl_path = package_path ~ '/templates/team-setup/duckuments-publish.yml' %}

  {% set existing = run_query('select count(*) from glob(' ~ q(dest) ~ ')') %}
  {% if existing.columns[0].values()[0] | int > 0 and not overwrite %}
    {% do exceptions.raise_compiler_error("duckuments: " ~ dest ~ " already exists. Run again with overwrite: true to replace it.") %}
  {% endif %}

  {% set src = run_query('select content from read_text(' ~ q(tpl_path) ~ ')') %}
  {% if src.rows | length == 0 %}
    {% do exceptions.raise_compiler_error("duckuments: could not read " ~ tpl_path ~ ". Run it from the dbt project folder after dbt deps, or set package_path.") %}
  {% endif %}
  {% set text = src.columns[0].values()[0] | replace('\r\n', '\n') | replace('__DB__', database) | replace('__OWNER__', owner) | replace('__REF__', ref) | replace('__PROJECT_DIR__', project_dir) | replace('__TARGET_DB__', target_database) | replace('__DBT_VARS__', dbt_vars) | replace('__PKG_REV__', ref if add_package else '') | replace('__GH_ENV__', github_environment) | replace('__DEPLOY_GUIDE__', 'true' if deploy_guide else 'false') %}
  {% if trigger == 'release' %}
    {% set text = text | replace('  push:\n    branches: [main]', '  release:\n    types: [published]') | replace('On every push to main it publishes', 'When a release is published (or run by hand) it publishes') %}
  {% endif %}

  {# DuckDB writes the text as it is: no quoting, and the one newline it adds ends the file #}
  {% do run_query("copy (select rtrim(" ~ q(text) ~ ", chr(10)) as c) to " ~ q(dest) ~ " (format csv, header false, quote '', escape '', delimiter '\x01')") %}
  {% do log('duckuments: wrote ' ~ dest, info=true) %}
  {% do log('duckuments: next, add a MOTHERDUCK_TOKEN secret (repository or environment) (a read/write token for ' ~ owner ~ '), commit the file, and push.', info=true) %}
{% endmacro %}
