{#
  Creates or updates the dbt-duckuments Dive in MotherDuck, using MotherDuck's Dive SQL functions.
  The Dive source ships inside this package (dive/duckuments.tsx), so there is nothing to import by hand.

    dbt run-operation duckuments.deploy_dive
    dbt run-operation duckuments.deploy_dive --args '{database: duckuments, grant: organization}'

  Arguments (and the vars that set them):
    database  the database the Dive reads          (var duckuments_database, default as for publish)
    title     the Dive's title, also how it is found again on the next run   (var duckuments_dive_title, default dbt-duckuments)
    grant     organization | none | a role name    (var duckuments_dive_grant, default none: only you can open it)
    path      where the Dive source is             (var duckuments_dive_path, default dbt_packages/duckuments/dive/duckuments.tsx,
              relative to where dbt runs; change it if you set a different packages-install-path)

  Sharing a Dive does not share its data: people also need read access to the database (the share that publish can create).
  Run it with the same account that owns the database. It is explicit, like publish: nothing runs on its own.
#}
{% macro deploy_dive(database=none, title=none, grant=none, path=none) %}
  {% if not execute %}{{ return('') }}{% endif %}
  {% if target.type != 'duckdb' or not (target.path or '').startswith('md:') %}
    {% do exceptions.raise_compiler_error("duckuments.deploy_dive needs a MotherDuck connection (a duckdb output whose path starts with md:), because Dives live in MotherDuck.") %}
  {% endif %}

  {% set q = duckuments.duckuments__q %}
  {% set db = duckuments.duckuments__resolve(database)['database'] %}
  {% do duckuments.duckuments__check_owner(db) %}
  {% set dive_title = title or var('duckuments_dive_title', 'dbt-duckuments') %}
  {% set who = grant if grant is not none else var('duckuments_dive_grant', 'none') %}
  {% set src_path = path or var('duckuments_dive_path', 'dbt_packages/duckuments/dive/duckuments.tsx') %}

  {% set src = run_query('select content from read_text(' ~ q(src_path) ~ ')') %}
  {% if src.rows | length == 0 %}
    {% do exceptions.raise_compiler_error("duckuments.deploy_dive could not read the Dive source at '" ~ src_path ~ "'. Run it from the dbt project folder after dbt deps, or set the var duckuments_dive_path.") %}
  {% endif %}
  {% set content = src.columns[0].values()[0] | replace('md:your_database', 'md:' ~ db) %}
  {% set resources = "[{'url': " ~ q('md:' ~ db) ~ ", 'alias': 'dbt_docs'}]" %}

  {# own Dive with this title: update it (new version), otherwise create it #}
  {% set found = run_query('select id from md_list_dives() where title = ' ~ q(dive_title) ~ ' and owner_name = current_user order by created_at limit 1') %}
  {% if found.rows | length > 0 %}
    {% set dive_id = found.columns[0].values()[0] | string %}
    {% do run_query('select * from md_update_dive_content(id := ' ~ q(dive_id) ~ ', content := ' ~ q(content) ~ ', description := ' ~ q('dbt docs, with a quack.') ~ ', required_resources := ' ~ resources ~ ')') %}
    {% do log('duckuments: updated the Dive "' ~ dive_title ~ '" (' ~ dive_id ~ ')', info=true) %}
  {% else %}
    {% set made = run_query('select id from md_create_dive(title := ' ~ q(dive_title) ~ ', content := ' ~ q(content) ~ ', description := ' ~ q('dbt docs, with a quack.') ~ ', required_resources := ' ~ resources ~ ')') %}
    {% set dive_id = made.columns[0].values()[0] | string %}
    {% do log('duckuments: created the Dive "' ~ dive_title ~ '" (' ~ dive_id ~ ')', info=true) %}
  {% endif %}

  {% if who | lower == 'organization' %}
    {% do run_query("grant read on dive " ~ q(dive_id) ~ " to organization") %}
    {% do log('duckuments: everyone in the organisation can open it', info=true) %}
  {% elif who | lower != 'none' %}
    {% do run_query("grant read on dive " ~ q(dive_id) ~ " to role " ~ adapter.quote(who)) %}
    {% do log('duckuments: the role ' ~ who ~ ' can open it', info=true) %}
  {% endif %}
{% endmacro %}
