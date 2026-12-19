{#
  Creates or updates the dbt-duckuments Dive in MotherDuck, using MotherDuck's Dive SQL functions.
  The Dive source ships inside this package (dive/duckuments.tsx), so there is nothing to import by hand.

    dbt run-operation duckuments.deploy_dive
    dbt run-operation duckuments.deploy_dive --args '{database: duckuments, grant: organization}'

  Arguments (and the vars that set them):
    database  the database the Dive reads          (var duckuments_database, default as for publish)
    title     the Dive's title, also how it is found again on the next run   (var duckuments_dive_title, default dbt-duckuments)
    grant     organization | none | a role name    (var duckuments_dive_grant, default none: only you can open it)
    share     the share the Dive should read, which is what lets other people open it   (var duckuments_share, default none: reads the database itself, which only its owner can open)
    status    ready | draft | endorsed | archived   (var duckuments_dive_status, default ready; endorsed needs an admin)
    path      where the Dive source is             (var duckuments_dive_path, default dbt_packages/duckuments/dive/duckuments.tsx,
              relative to where dbt runs; change it if you set a different packages-install-path)

  Sharing a Dive does not share its data: people also need read access to the database (the share that publish can create).
  Run it with the same account that owns the database. It is explicit, like publish: nothing runs on its own.
#}
{% macro deploy_dive(database=none, title=none, grant=none, path=none, status=none, share=none) %}
  {% if not execute %}{{ return('') }}{% endif %}
  {% if target.type != 'duckdb' or not (target.path or '').startswith('md:') %}
    {% do exceptions.raise_compiler_error("duckuments.deploy_dive needs a MotherDuck connection (a duckdb output whose path starts with md:), because Dives live in MotherDuck.") %}
  {% endif %}

  {% set q = duckuments.duckuments__q %}
  {% set db = duckuments.duckuments__resolve(database)['database'] %}
  {% do duckuments.duckuments__check_owner(db) %}
  {% set dive_title = title or var('duckuments_dive_title', 'dbt-duckuments') %}
  {% set who = grant if grant is not none else var('duckuments_dive_grant', 'none') %}
  {% set dive_status = (status or var('duckuments_dive_status', 'ready')) | lower %}
  {% if dive_status not in ['draft', 'ready', 'endorsed', 'archived'] %}
    {% do exceptions.raise_compiler_error("duckuments.deploy_dive: status must be draft, ready, endorsed or archived, not '" ~ dive_status ~ "'.") %}
  {% endif %}
  {% set src_path = path or var('duckuments_dive_path', 'dbt_packages/duckuments/dive/duckuments.tsx') %}

  {% set src = run_query('select content from read_text(' ~ q(src_path) ~ ')') %}
  {% if src.rows | length == 0 %}
    {% do exceptions.raise_compiler_error("duckuments.deploy_dive could not read the Dive source at '" ~ src_path ~ "'. Run it from the dbt project folder after dbt deps, or set the var duckuments_dive_path.") %}
  {% endif %}
  {# Other people cannot attach the database, only its share, so the Dive reads the share when there is one #}
  {% set share_name = share or var('duckuments_share', '') %}
  {% set read_url = 'md:' ~ db %}
  {% if share_name %}
    {% set sh = run_query('select url from md_information_schema.owned_shares where name = ' ~ q(share_name) ~ ' and source_db_name = ' ~ q(db) ~ ' limit 1') %}
    {% if sh.rows | length > 0 %}
      {% set read_url = sh.columns[0].values()[0] | string %}
    {% else %}
      {% do log('duckuments: no share called ' ~ share_name ~ ' on ' ~ db ~ ' (owned by this account), so the Dive reads the database and only its owner can open it.', info=true) %}
    {% endif %}
  {% endif %}
  {% set content = src.columns[0].values()[0] | replace('md:your_database', read_url) %}
  {% set resources = "[{'url': " ~ q(read_url) ~ ", 'alias': 'dbt_docs'}]" %}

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

  {# status belongs to a version, so set it after every create or update #}
  {% do run_query('select * from md_update_dive_status(id := ' ~ q(dive_id) ~ '::uuid, status := ' ~ q(dive_status) ~ ')') %}
  {% do log('duckuments: marked the Dive ' ~ dive_status, info=true) %}

  {% if who | lower == 'organization' %}
    {% do run_query("grant read on dive " ~ q(dive_id) ~ " to organization") %}
    {% do log('duckuments: everyone in the organisation can open it', info=true) %}
  {% elif who | lower != 'none' %}
    {# a role grant replaces an earlier organisation-wide one, so the Dive and its share reach the same people #}
    {% do run_query("revoke read on dive " ~ q(dive_id) ~ " from organization") %}
    {% do run_query("grant read on dive " ~ q(dive_id) ~ " to role " ~ adapter.quote(who)) %}
    {% do log('duckuments: the role ' ~ who ~ ' can open it', info=true) %}
  {% endif %}
{% endmacro %}
