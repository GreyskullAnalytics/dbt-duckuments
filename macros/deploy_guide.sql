{#
  Creates or updates the dbt-duckuments Guide in MotherDuck: a short Markdown document that tells AI agents (through MCP) what the
  tables mean and how they join, so they get questions about your documentation right. The Guide ships inside this package
  (guides/duckuments.md), so there is nothing to write by hand.

    dbt run-operation duckuments.deploy_guide
    dbt run-operation duckuments.deploy_guide --args '{database: duckuments, access: organization}'

  Arguments (and the vars that set them):
    database  the database the Guide describes      (var duckuments_database, default as for publish)
    access    user | organization                   (var duckuments_guide_access, default user: only you can read it)
    title     the Guide's title, also how it is found again on the next run   (var duckuments_guide_title, default dbt-duckuments: the tables)
    topic     the Guide's topic path                (var duckuments_guide_topic, default dbt-duckuments/tables)
    path      where the Guide source is             (var duckuments_guide_path, default dbt_packages/duckuments/guides/duckuments.md)

  Its examples name the database and schema, so run it with the same vars as publish. Agents need to attach the share to query it.
  Optional and explicit, like publish: nothing runs on its own.
#}
{% macro deploy_guide(database=none, access=none, title=none, topic=none, path=none) %}
  {% if not execute %}{{ return('') }}{% endif %}
  {% if target.type != 'duckdb' or not (target.path or '').startswith('md:') %}
    {% do exceptions.raise_compiler_error("duckuments.deploy_guide needs a MotherDuck connection (a duckdb output whose path starts with md:), because Guides live in MotherDuck.") %}
  {% endif %}

  {% set q = duckuments.duckuments__q %}
  {% set db = duckuments.duckuments__resolve(database)['database'] %}
  {% do duckuments.duckuments__check_owner(db) %}
  {% set schema = var('duckuments_schema', 'dbtdocs') %}
  {% set guide_title = title or var('duckuments_guide_title', 'dbt-duckuments: the tables') %}
  {% set guide_topic = topic or var('duckuments_guide_topic', 'dbt-duckuments/tables') %}
  {% set who = (access or var('duckuments_guide_access', 'user')) | lower %}
  {% if who not in ['user', 'organization'] %}
    {% do exceptions.raise_compiler_error("duckuments.deploy_guide: access must be user or organization, not '" ~ who ~ "'.") %}
  {% endif %}
  {% set src_path = path or var('duckuments_guide_path', 'dbt_packages/duckuments/guides/duckuments.md') %}

  {% set src = run_query('select content from read_text(' ~ q(src_path) ~ ')') %}
  {% if src.rows | length == 0 %}
    {% do exceptions.raise_compiler_error("duckuments.deploy_guide could not read the Guide at '" ~ src_path ~ "'. Run it from the dbt project folder after dbt deps, or set the var duckuments_guide_path.") %}
  {% endif %}
  {% set content = src.columns[0].values()[0] | replace('\r\n', '\n') | replace('__DB__', db) | replace('__SCHEMA__', schema) %}
  {% set description = 'Read before answering questions about the documentation of a dbt project: models, sources, columns, tests, lineage and documentation coverage, published by dbt-duckuments.' %}

  {# own Guide with this title: update it (new version), otherwise create it #}
  {% set found = run_query('select id from md_list_guides() where title = ' ~ q(guide_title) ~ ' and owner_name = current_user order by created_at limit 1') %}
  {% if found.rows | length > 0 %}
    {% set guide_id = found.columns[0].values()[0] | string %}
    {% do run_query('select * from md_update_guide(id := ' ~ q(guide_id) ~ ', content := ' ~ q(content) ~ ', change_comment := ' ~ q('Updated by dbt-duckuments deploy_guide') ~ ')') %}
    {% do log('duckuments: updated the Guide "' ~ guide_title ~ '" (' ~ guide_id ~ ')', info=true) %}
  {% else %}
    {% set made = run_query('select id from md_create_guide(title := ' ~ q(guide_title) ~ ', content := ' ~ q(content) ~ ', topic := ' ~ q(guide_topic) ~ ', description := ' ~ q(description) ~ ', access := ' ~ q(who) ~ ')') %}
    {% set guide_id = made.columns[0].values()[0] | string %}
    {% do log('duckuments: created the Guide "' ~ guide_title ~ '" (' ~ guide_id ~ ')', info=true) %}
  {% endif %}

  {# access can change between runs, so set it every time #}
  {% do run_query('select * from md_set_guide_access(id := ' ~ q(guide_id) ~ ', access := ' ~ q(who) ~ ')') %}
  {% do log('duckuments: Guide access is ' ~ who, info=true) %}
{% endmacro %}
