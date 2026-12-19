{#
  Appends one row to `history` for this publish: counts and documentation coverage, so the Dive can show a trend.
  Called by publish after the slice is written. Turn it off with the var duckuments_keep_history: false.
#}
{% macro duckuments__record_history(fq, pname, env) %}
  {% set q = duckuments.duckuments__q %}
  {% set kn = ' project_name = ' ~ q(pname) ~ ' and environment = ' ~ q(env) %}
  {% set built = "('model', 'seed', 'snapshot')" %}
  {% set cols = duckuments.duckuments__names(duckuments.duckuments__tables()['history']) %}
  {% do run_query('insert into ' ~ fq ~ '.history (' ~ cols | join(', ') ~ ')
    select ' ~ q(pname) ~ ', ' ~ q(env) ~ ', ' ~ q(invocation_id) ~ ', cast(' ~ q(run_started_at.strftime('%Y-%m-%d %H:%M:%S')) ~ ' as timestamp),
      count(*),
      count(*) filter (where n.resource_type = \'model\'), count(*) filter (where n.resource_type = \'source\'),
      count(*) filter (where n.resource_type = \'seed\'), count(*) filter (where n.resource_type = \'snapshot\'),
      (select count(*) from ' ~ fq ~ '.tests where ' ~ kn ~ '),
      count(*) filter (where n.resource_type = \'unit_test\'), count(*) filter (where n.resource_type = \'metric\'),
      count(*) filter (where n.resource_type = \'semantic_model\'),
      (select count(*) from ' ~ fq ~ '.columns c join ' ~ fq ~ '.nodes b on b.unique_id = c.unique_id and b.project_name = c.project_name and b.environment = c.environment where c.project_name = ' ~ q(pname) ~ ' and c.environment = ' ~ q(env) ~ ' and b.resource_type in ' ~ built ~ '),
      (select count(*) from ' ~ fq ~ '.columns c join ' ~ fq ~ '.nodes b on b.unique_id = c.unique_id and b.project_name = c.project_name and b.environment = c.environment where c.project_name = ' ~ q(pname) ~ ' and c.environment = ' ~ q(env) ~ ' and b.resource_type in ' ~ built ~ ' and c.has_description),
      count(*) filter (where n.resource_type in ' ~ built ~ ' and not exists (select 1 from ' ~ fq ~ '.tests t where t.project_name = n.project_name and t.environment = n.environment and t.node_id = n.unique_id)),
      count(*) filter (where n.resource_type in ' ~ built ~ ' and trim(coalesce(n.description, \'\')) = \'\'),
      count(*) filter (where n.resource_type = \'source\' and n.freshness_json is null)
    from ' ~ fq ~ '.nodes n where n.project_name = ' ~ q(pname) ~ ' and n.environment = ' ~ q(env)) %}
{% endmacro %}
