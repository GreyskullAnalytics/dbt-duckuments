{#
  Optional. Keeps a history of run results (status and timings per node and invocation).
  Either call it from your own hook:
    on-run-end:
      - "{{ duckuments.store_run_results(results) }}"
  (dbt-duckuments installs no hook of its own.)
#}
{% macro store_run_results(results) %}
  {% if not execute or results | length == 0 %}{{ return('') }}{% endif %}
  {% set q = duckuments.duckuments__q %}
  {% set pname = var('duckuments_project_name', project_name) %}
  {% set env = var('duckuments_environment', target.name) %}
  {% set db = duckuments.duckuments__resolve(none)['database'] %}
  {% set T = duckuments.duckuments__tables() %}
  {% set fq = duckuments.duckuments__ensure_tables(db, var('duckuments_schema', 'dbtdocs')) %}
  {% set rows = [] %}
  {% for r in results %}
    {% do rows.append('(' ~ [
      q(pname), q(env), q(invocation_id), 'cast(' ~ q(run_started_at.strftime('%Y-%m-%d %H:%M:%S')) ~ ' as timestamp)',
      q(r.node.unique_id), q(r.status | string), (r.execution_time | string),
      ((r.adapter_response.rows_affected | string) if (r.adapter_response and r.adapter_response.rows_affected is number) else 'NULL'),
      q(r.message)
    ] | join(', ') ~ ')') %}
  {% endfor %}
  {% do duckuments.duckuments__insert(fq ~ '.run_results', duckuments.duckuments__names(T['run_results']), rows) %}
  {% do adapter.commit() %}
{% endmacro %}
