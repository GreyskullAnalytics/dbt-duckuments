{#
  duckuments.publish: write this dbt project's graph into shared tables.

  Usage:
    dbt run-operation duckuments.publish
    dbt run-operation duckuments.publish --args '{database: duckuments, include_sql: false}'

  Reads dbt's own `graph` (no manifest.json or catalog.json to load) and writes nodes, columns, edges,
  tests and project tables. Every row carries project_name and environment, so many projects can write
  to the same database. Each publish replaces only its own project + environment slice.
  Column types come from DuckDB's catalog, so undocumented columns show up too.

  Arguments (all optional; each has a matching var, see dbt_project.yml):
    database       database to write to                (var duckuments_database; default: a personal duckuments_<account> database on MotherDuck, else the target database)
    target_schema  schema to write to                  (var duckuments_schema, default: dbtdocs)
    project        project label                       (var duckuments_project_name, default: dbt project name)
    environment    environment label                   (var duckuments_environment, default: target name)
    include_sql    false strips raw and compiled SQL   (var duckuments_include_sql, default: true)
    row_counts     none | estimate | exact             (var duckuments_row_counts, default: estimate)
    results        the `results` of an on-run-end hook (supplies compiled SQL; pass it from your own on-run-end)
#}
{% macro publish(database=none, target_schema=none, project=none, environment=none, include_sql=none, row_counts=none, results=none) %}
  {% if not execute %}{{ return('') }}{% endif %}

  {% if target.type != 'duckdb' %}
    {% do exceptions.raise_compiler_error("duckuments writes to DuckDB or MotherDuck (dbt-duckdb), but target '" ~ target.name ~ "' is type '" ~ target.type ~ "'. Add a duckdb or motherduck output to profiles.yml and run again with --target <that output>.") %}
  {% endif %}

  {% set q = duckuments.duckuments__q %}
  {% set resolved = duckuments.duckuments__resolve(database) %}
  {% set db = resolved['database'] %}
  {% set on_md = (target.path or '').startswith('md:') %}
  {# Personal mode, or team mode (duckuments_owner set), creates a missing database. In team mode the owner check runs first, so a
     person who is not the service account can never create a stray copy. #}
  {% if var('duckuments_owner', none) %}{% do duckuments.duckuments__check_owner(db) %}{% endif %}
  {% if (resolved['personal'] or var('duckuments_owner', none)) and on_md and var('duckuments_create_database', true) and db != target.database %}
    {% do run_query('create database if not exists "' ~ db ~ '"') %}
  {% endif %}
  {% do duckuments.duckuments__check_owner(db) %}
  {# Optional: share the database read-only with the organisation (var duckuments_share = the share's name). Safe to repeat. #}
  {% if var('duckuments_share', none) and on_md and var('duckuments_owner', none) %}
    {% set made_share = run_query('create share if not exists "' ~ var('duckuments_share') ~ '" from "' ~ db ~ '" (access restricted, visibility discoverable, update automatic)') %}
    {% if var('duckuments_share_role', none) %}
      {% do run_query('grant read on share "' ~ var('duckuments_share') ~ '" to role "' ~ var('duckuments_share_role') ~ '"') %}
    {% endif %}
    {% if made_share.rows | length > 0 %}
      {% do log("duckuments: to query it yourself, attach the share once: ATTACH '" ~ made_share.columns[0].values()[0] ~ "' AS duckuments;", info=true) %}
    {% endif %}
  {% endif %}
  {% set pname = project or var('duckuments_project_name', project_name) %}
  {% set env = environment or var('duckuments_environment', target.name) %}
  {% set schema_name = target_schema or var('duckuments_schema', 'dbtdocs') %}
  {% set with_sql = include_sql if include_sql is not none else var('duckuments_include_sql', true) %}
  {% set count_mode = row_counts or var('duckuments_row_counts', 'estimate') %}
  {% set sfx = invocation_id | replace('-', '_') %}
  {% set T = duckuments.duckuments__tables() %}
  {% set n_cols = duckuments.duckuments__names(T['nodes']) %}
  {% set key = ' project_name = ' ~ q(pname) ~ ' and environment = ' ~ q(env) %}

  {# compiled SQL: older dbt versions only expose it on the run results, newer ones also on the graph #}
  {% set compiled_map = {} %}
  {% for r in (results or []) %}
    {% if r.node and r.node.compiled_code %}{% do compiled_map.update({r.node.unique_id: r.node.compiled_code}) %}{% endif %}
  {% endfor %}

  {# ---- collect rows from the graph ---- #}
  {% set node_rows = [] %}
  {% set stg_rows = [] %}
  {% set edge_rows = [] %}
  {% set test_rows = [] %}
  {% set built = ['model', 'seed', 'snapshot', 'analysis'] %}


  {% for uid, n in graph.nodes.items() %}
    {% if n.resource_type in built %}
      {% set cfg = n.config or {} %}
      {% set compiled = ((n.compiled_code or compiled_map.get(uid)) or none) if with_sql else none %}
      {% do node_rows.append(duckuments.duckuments__row(T['nodes'], {
        'project_name': pname, 'environment': env, 'unique_id': uid, 'resource_type': n.resource_type, 'name': n.name,
        'package_name': n.package_name, 'database_name': n.database, 'schema_name': n.schema,
        'relation_name': (n.alias or n.name) if n.resource_type != 'analysis' else none,
        'description': n.description or '', 'materialization': cfg.get('materialized'), 'file_path': n.original_file_path,
        'tags_json': tojson(n.tags or []), 'meta_json': tojson(n.meta or {}), 'config_json': tojson(cfg),
        'raw_sql': n.raw_code if with_sql else none, 'compiled_sql': compiled,
        'checksum': (n.checksum.checksum if n.checksum else none),
        'group_name': n.group, 'access': n.access, 'contract_enforced': ((n.contract.enforced or false) if n.contract else false),
        'language': n.language, 'version': (n.version | string) if n.version is not none else none,
        'latest_version': (n.latest_version | string) if n.latest_version is not none else none,
        'deprecation_date': (n.deprecation_date | string) if n.deprecation_date is not none else none
      }) | trim) %}
      {% do stg_rows.extend(duckuments.duckuments__stage_cols(uid, n.columns)) %}
      {% for p in n.depends_on.nodes %}
        {% if not p.startswith('macro.') %}{% do edge_rows.append('(' ~ q(pname) ~ ', ' ~ q(env) ~ ', ' ~ q(p) ~ ', ' ~ q(uid) ~ ')') %}{% endif %}
      {% endfor %}
    {% elif n.resource_type == 'test' %}
      {% set tm = n.test_metadata %}
      {% set cfg = n.config or {} %}
      {% set attached = n.attached_node %}
      {% if attached is none %}
        {% set parents = n.depends_on.nodes | reject('match', '^macro\\.') | list %}
        {% set attached = parents[0] if parents | length > 0 else none %}
      {% endif %}
      {% do test_rows.append(duckuments.duckuments__row(T['tests'], {
        'project_name': pname, 'environment': env, 'test_id': uid, 'test_name': n.name, 'test_type': tm.name if tm else 'singular',
        'node_id': attached, 'column_name': n.column_name, 'severity': cfg.get('severity'), 'kwargs_json': tojson(tm.kwargs if tm else {}),
        'where_clause': cfg.get('where'), 'warn_if': cfg.get('warn_if'), 'error_if': cfg.get('error_if'),
        'store_failures': cfg.get('store_failures') or false, 'tags_json': tojson(n.tags or []), 'package_name': n.package_name
      }) | trim) %}
    {% endif %}
  {% endfor %}

  {% for uid, s in graph.sources.items() %}
    {% do node_rows.append(duckuments.duckuments__row(T['nodes'], {
      'project_name': pname, 'environment': env, 'unique_id': uid, 'resource_type': 'source', 'name': s.source_name ~ '.' ~ s.name,
      'package_name': s.package_name, 'database_name': s.database, 'schema_name': s.schema, 'relation_name': s.identifier or s.name,
      'description': s.description or '', 'materialization': 'source', 'file_path': s.original_file_path,
      'tags_json': tojson(s.tags or []), 'meta_json': tojson(s.meta or {}), 'config_json': tojson(s.config or {}),
      'loader': s.loader or none, 'source_name': s.source_name, 'loaded_at_field': s.loaded_at_field,
      'freshness_json': tojson(s.freshness) if (s.freshness and ((s.freshness.warn_after and s.freshness.warn_after.count) or (s.freshness.error_after and s.freshness.error_after.count))) else none
    }) | trim) %}
    {% do stg_rows.extend(duckuments.duckuments__stage_cols(uid, s.columns)) %}
  {% endfor %}

  {% for uid, e in graph.exposures.items() %}
    {% do node_rows.append(duckuments.duckuments__row(T['nodes'], {
      'project_name': pname, 'environment': env, 'unique_id': uid, 'resource_type': 'exposure', 'name': e.name,
      'package_name': e.package_name, 'description': e.description or '', 'file_path': e.original_file_path,
      'tags_json': tojson(e.tags or []), 'meta_json': tojson(e.meta or {}),
      'owner_name': e.owner.name if e.owner else none, 'owner_email': e.owner.email if e.owner else none,
      'maturity': e.maturity, 'url': e.url, 'exposure_type': e.type
    }) | trim) %}
    {% for p in e.depends_on.nodes %}
      {% do edge_rows.append('(' ~ q(pname) ~ ', ' ~ q(env) ~ ', ' ~ q(p) ~ ', ' ~ q(uid) ~ ')') %}
    {% endfor %}
  {% endfor %}

  {# metrics, semantic models, saved queries and unit tests: stored as nodes, with their own fields in details_json #}
  {% set extra = [['unit_tests', 'unit_test'], ['metrics', 'metric'], ['semantic_models', 'semantic_model'], ['saved_queries', 'saved_query']] %}
  {% for pair in extra %}
    {% for uid, n in (graph.get(pair[0]) or {}).items() %}
      {% if pair[1] == 'unit_test' %}
        {% set details = {'model': n.get('model'), 'given': n.get('given'), 'expect': n.get('expect'), 'versions': n.get('versions'), 'overrides': n.get('overrides')} %}
      {% elif pair[1] == 'metric' %}
        {% set details = {'label': n.get('label'), 'metric_type': n.get('metric_type') or n.get('type'), 'type_params': n.get('type_params'), 'filter': n.get('filter'), 'expression': n.get('expression')} %}
      {% elif pair[1] == 'semantic_model' %}
        {% set details = {'model': n.get('model'), 'label': n.get('label'), 'defaults': n.get('defaults'), 'entities': n.get('entities'), 'dimensions': n.get('dimensions'), 'measures': n.get('measures'), 'primary_entity': n.get('primary_entity')} %}
      {% else %}
        {% set details = {'label': n.get('label'), 'query_params': n.get('query_params'), 'exports': n.get('exports')} %}
      {% endif %}
      {% set dep = n.get('depends_on') or {} %}
      {% do node_rows.append(duckuments.duckuments__row(T['nodes'], {
        'project_name': pname, 'environment': env, 'unique_id': uid, 'resource_type': pair[1], 'name': n.get('name'),
        'package_name': n.get('package_name'), 'description': n.get('description') or '',
        'file_path': n.get('original_file_path') or ((n.get('defined_at') or {}).get('file')),
        'tags_json': tojson(n.get('tags') or []), 'meta_json': tojson(n.get('meta') or {}), 'config_json': tojson(n.get('config') or {}),
        'details_json': tojson(details)
      }) | trim) %}
      {% for p in (dep.get('nodes') or []) %}
        {% do edge_rows.append('(' ~ q(pname) ~ ', ' ~ q(env) ~ ', ' ~ q(p) ~ ', ' ~ q(uid) ~ ')') %}
      {% endfor %}
    {% endfor %}
  {% endfor %}

  {# ---- make sure the shared tables exist, then replace this project's slice ---- #}
  {% set fq = duckuments.duckuments__ensure_tables(db, schema_name) %}
  {% set prev = fq ~ '._prev_' ~ sfx %}
  {% set stg = fq ~ '._stg_' ~ sfx %}

  {# remember compiled SQL from earlier publishes, so a partial run (dbt run --select x) does not wipe it #}
  {% if with_sql %}
    {% do run_query('create or replace table ' ~ prev ~ ' as select unique_id, checksum, compiled_sql from ' ~ fq ~ '.nodes where ' ~ key ~ ' and compiled_sql is not null') %}
  {% endif %}

  {% for tname in ['nodes', 'columns', 'edges', 'tests', 'project'] %}
    {% do run_query('delete from ' ~ fq ~ '.' ~ tname ~ ' where (' ~ key ~ ')') %}
  {% endfor %}

  {% do duckuments.duckuments__insert(fq ~ '.nodes', n_cols, node_rows) %}
  {% do duckuments.duckuments__insert(fq ~ '.edges', ['project_name', 'environment', 'parent_id', 'child_id'], edge_rows) %}
  {# keep only edges whose ends are nodes of this project (drops analyses of other packages, unit tests and so on) #}
  {% do run_query('delete from ' ~ fq ~ '.edges where ' ~ key ~ ' and (parent_id not in (select unique_id from ' ~ fq ~ '.nodes where ' ~ key ~ ') or child_id not in (select unique_id from ' ~ fq ~ '.nodes where ' ~ key ~ '))') %}
  {% do duckuments.duckuments__insert(fq ~ '.tests', duckuments.duckuments__names(T['tests']), test_rows) %}

  {% if with_sql %}
    {% do run_query('update ' ~ fq ~ '.nodes as n set compiled_sql = p.compiled_sql from ' ~ prev ~ ' as p where n.project_name = ' ~ q(pname) ~ ' and n.environment = ' ~ q(env) ~ ' and n.unique_id = p.unique_id and n.checksum = p.checksum and n.compiled_sql is null') %}
    {% do run_query('drop table ' ~ prev) %}
  {% endif %}

  {# columns: documented columns joined to what actually exists in the database #}
  {% do run_query('create or replace table ' ~ stg ~ ' (unique_id varchar, column_name varchar, description varchar, declared_type varchar, tags_json varchar, meta_json varchar)') %}
  {% do duckuments.duckuments__insert(stg, ['unique_id', 'column_name', 'description', 'declared_type', 'tags_json', 'meta_json'], stg_rows) %}
  {% do run_query('insert into ' ~ fq ~ '.columns (project_name, environment, unique_id, column_name, ordinal, description, data_type, is_declared, exists_in_database, has_description, tags_json, meta_json)
      select ' ~ q(pname) ~ ', ' ~ q(env) ~ ', coalesce(d.unique_id, a.unique_id), coalesce(d.column_name, a.column_name), a.ordinal,
             coalesce(d.description, \'\'), coalesce(a.actual_type, d.declared_type),
             d.unique_id is not null, a.unique_id is not null, coalesce(trim(d.description), \'\') <> \'\', d.tags_json, d.meta_json
      from ' ~ stg ~ ' d
      full outer join (
        select n.unique_id, c.column_name, c.column_index as ordinal, c.data_type as actual_type
        from ' ~ fq ~ '.nodes n
        join duckdb_columns() c
          on lower(c.database_name) = lower(n.database_name) and lower(c.schema_name) = lower(n.schema_name) and lower(c.table_name) = lower(n.relation_name)
        where n.project_name = ' ~ q(pname) ~ ' and n.environment = ' ~ q(env) ~ ' and n.resource_type not in (\'exposure\', \'analysis\')
      ) a on d.unique_id = a.unique_id and lower(d.column_name) = lower(a.column_name)') %}
  {% do run_query('drop table ' ~ stg) %}

  {# row counts #}
  {% if count_mode == 'estimate' %}
    {% do run_query('update ' ~ fq ~ '.nodes as n set estimated_rows = nullif(t.estimated_size, 0)
        from duckdb_tables() t
        where n.project_name = ' ~ q(pname) ~ ' and n.environment = ' ~ q(env) ~ '
          and lower(t.database_name) = lower(n.database_name) and lower(t.schema_name) = lower(n.schema_name) and lower(t.table_name) = lower(n.relation_name)') %}
  {% elif count_mode == 'exact' %}
    {% set rels = run_query('select unique_id, database_name, schema_name, relation_name from ' ~ fq ~ '.nodes where ' ~ key ~ ' and resource_type in (\'model\', \'seed\', \'snapshot\', \'source\')') %}
    {% for r in rels.rows %}
      {% set cnt = run_query('select count(*) from ' ~ adapter.quote(r[1]) ~ '.' ~ adapter.quote(r[2]) ~ '.' ~ adapter.quote(r[3])) %}
      {% do run_query('update ' ~ fq ~ '.nodes set estimated_rows = ' ~ cnt.rows[0][0] ~ ' where ' ~ key ~ ' and unique_id = ' ~ q(r[0])) %}
    {% endfor %}
  {% endif %}

  {# project: one row describing this publish #}
  {% do duckuments.duckuments__insert(fq ~ '.project', duckuments.duckuments__names(T['project']), [
      '(' ~ [q(pname), q(env), q(dbt_version), q(target.name), q(target.type), q(invocation_id), q(flags.WHICH),
             'cast(' ~ q(run_started_at.strftime('%Y-%m-%d %H:%M:%S')) ~ ' as timestamp)', duckuments.duckuments__b(with_sql),
             q('0.2.0-beta.12'), q(var('duckuments_overview', none))] | join(', ') ~ ')']) %}

  {% if var('duckuments_keep_history', true) %}
    {% do duckuments.duckuments__record_history(fq, pname, env) %}
  {% endif %}

  {% do adapter.commit() %}
  {{ log('duckuments: published ' ~ pname ~ ' (' ~ env ~ '): ' ~ (node_rows | length) ~ ' nodes, ' ~ (edge_rows | length) ~ ' edges, ' ~ (test_rows | length) ~ ' tests to ' ~ fq, info=true) }}
{% endmacro %}
