{#
  The shape of every table the package writes. Each table starts with project_name and environment,
  so many dbt projects (and many environments of one project) can share one database.
  Adding a column here is safe: `publish` adds missing columns to existing tables on the next run.
#}
{% macro duckuments__tables() %}
  {% set key = [['project_name', 'varchar'], ['environment', 'varchar']] %}
  {{ return({
    'nodes': key + [
      ['unique_id', 'varchar'], ['resource_type', 'varchar'], ['name', 'varchar'], ['package_name', 'varchar'],
      ['database_name', 'varchar'], ['schema_name', 'varchar'], ['relation_name', 'varchar'],
      ['description', 'varchar'], ['materialization', 'varchar'], ['file_path', 'varchar'],
      ['tags_json', 'varchar'], ['meta_json', 'varchar'], ['config_json', 'varchar'],
      ['raw_sql', 'varchar'], ['compiled_sql', 'varchar'], ['checksum', 'varchar'],
      ['loader', 'varchar'], ['source_name', 'varchar'], ['loaded_at_field', 'varchar'], ['freshness_json', 'varchar'],
      ['group_name', 'varchar'], ['access', 'varchar'], ['contract_enforced', 'boolean'], ['language', 'varchar'],
      ['version', 'varchar'], ['latest_version', 'varchar'], ['deprecation_date', 'varchar'],
      ['owner_name', 'varchar'], ['owner_email', 'varchar'], ['maturity', 'varchar'], ['url', 'varchar'], ['exposure_type', 'varchar'],
      ['estimated_rows', 'bigint'], ['details_json', 'varchar']
    ],
    'columns': key + [
      ['unique_id', 'varchar'], ['column_name', 'varchar'], ['ordinal', 'bigint'], ['description', 'varchar'], ['data_type', 'varchar'],
      ['is_declared', 'boolean'], ['exists_in_database', 'boolean'], ['has_description', 'boolean'],
      ['tags_json', 'varchar'], ['meta_json', 'varchar']
    ],
    'edges': key + [['parent_id', 'varchar'], ['child_id', 'varchar']],
    'tests': key + [
      ['test_id', 'varchar'], ['test_name', 'varchar'], ['test_type', 'varchar'], ['node_id', 'varchar'], ['column_name', 'varchar'],
      ['severity', 'varchar'], ['kwargs_json', 'varchar'], ['where_clause', 'varchar'], ['warn_if', 'varchar'], ['error_if', 'varchar'],
      ['store_failures', 'boolean'], ['tags_json', 'varchar'], ['package_name', 'varchar']
    ],
    'project': key + [
      ['dbt_version', 'varchar'], ['target_name', 'varchar'], ['adapter', 'varchar'], ['invocation_id', 'varchar'], ['command', 'varchar'],
      ['published_at', 'timestamp'], ['includes_sql', 'boolean'], ['duckuments_version', 'varchar'], ['overview', 'varchar']
    ],
    'history': key + [
      ['invocation_id', 'varchar'], ['published_at', 'timestamp'], ['nodes_total', 'bigint'], ['models', 'bigint'], ['sources', 'bigint'],
      ['seeds', 'bigint'], ['snapshots', 'bigint'], ['tests', 'bigint'], ['unit_tests', 'bigint'], ['metrics', 'bigint'], ['semantic_models', 'bigint'],
      ['columns_total', 'bigint'], ['columns_described', 'bigint'], ['models_without_tests', 'bigint'], ['models_without_description', 'bigint'],
      ['sources_without_freshness', 'bigint']
    ],
    'run_results': key + [
      ['invocation_id', 'varchar'], ['run_at', 'timestamp'], ['unique_id', 'varchar'], ['status', 'varchar'],
      ['execution_seconds', 'double'], ['rows_affected', 'bigint'], ['message', 'varchar']
    ]
  }) }}
{% endmacro %}

{#- Create the schema and every table if missing, and add any column an older version did not have. -#}
{% macro duckuments__ensure_tables(db, schema_name) %}
  {% set fq = adapter.quote(db) ~ '.' ~ adapter.quote(schema_name) %}
  {% set defs = duckuments.duckuments__tables() %}
  {% do run_query('create schema if not exists ' ~ fq) %}
  {% set have = {} %}
  {% set existing = run_query("select lower(table_name), lower(column_name) from duckdb_columns() where lower(database_name) = lower(" ~ duckuments.duckuments__q(db) ~ ") and lower(schema_name) = lower(" ~ duckuments.duckuments__q(schema_name) ~ ")") %}
  {% set had_table = {} %}
  {% for r in existing.rows %}{% do have.update({r[0] ~ '.' ~ r[1]: true}) %}{% do had_table.update({r[0]: true}) %}{% endfor %}
  {% for tname, cols in defs.items() %}
    {% set defs_sql = [] %}
    {% for c in cols %}{% do defs_sql.append(c[0] ~ ' ' ~ c[1]) %}{% endfor %}
    {% do run_query('create table if not exists ' ~ fq ~ '.' ~ tname ~ ' (' ~ defs_sql | join(', ') ~ ')') %}
    {% for c in cols %}
      {% if had_table.get(tname) and not have.get(tname ~ '.' ~ c[0]) %}
        {% do run_query('alter table ' ~ fq ~ '.' ~ tname ~ ' add column if not exists ' ~ c[0] ~ ' ' ~ c[1]) %}
      {% endif %}
    {% endfor %}
  {% endfor %}
  {{ return(fq) }}
{% endmacro %}
