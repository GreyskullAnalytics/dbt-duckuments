{#
  Where does this publish write?  Order of precedence:
    1. the `database` argument
    2. the var duckuments_database                      (team mode: shared database owned by a service account)
    3. a personal database named duckuments_<account>   (MotherDuck connections only)
    4. the target's own database                        (plain DuckDB files)
  Returns a dict: {database, mode, user, personal}
#}
{% macro duckuments__resolve(database=none) %}
  {% set explicit = database or var('duckuments_database', none) %}
  {% set on_md = (target.path or '').startswith('md:') %}
  {% set user = var('duckuments_username', none) %}
  {% if not user and execute %}
    {% set user = run_query('select current_user').columns[0].values()[0] %}
  {% endif %}
  {% if explicit %}
    {% set mode = 'team' if var('duckuments_owner', none) else 'custom' %}
    {{ return({'database': explicit, 'mode': mode, 'user': user, 'personal': false}) }}
  {% elif on_md or var('duckuments_username', none) %}
    {% set clean = (user or 'me') | lower | replace('-', '_') | replace('.', '_') | replace('@', '_') | replace(' ', '_') %}
    {{ return({'database': 'duckuments_' ~ clean, 'mode': 'personal', 'user': user, 'personal': true}) }}
  {% else %}
    {{ return({'database': target.database, 'mode': 'local', 'user': user, 'personal': false}) }}
  {% endif %}
{% endmacro %}

{#
  dbt run-operation duckuments.setup
  Writes nothing. Says which mode you are in, where a publish would write, and what to put in the Dive.
#}
{% macro setup(database=none) %}
  {% if execute %}
    {% set r = duckuments.duckuments__resolve(database) %}
    {% set owner = var('duckuments_owner', none) %}
    {% do log('duckuments setup', info=true) %}
    {% do log('  mode:      ' ~ r['mode'] ~ (' (private to you unless you share it; a team should use team mode)' if r['personal'] else ''), info=true) %}
    {% do log('  database:  ' ~ r['database'] ~ '   schema: ' ~ var('duckuments_schema', 'duckuments'), info=true) %}
    {% do log('  account:   ' ~ r['user'], info=true) %}
    {% if owner %}
      {% do log('  owner:     ' ~ owner ~ (' (matches)' if owner == r['user'] else '  <-- DOES NOT MATCH, publish will stop'), info=true) %}
    {% endif %}
    {% do log("  Dive:      set REQUIRED_DATABASES to [{ type: 'database', path: 'md:" ~ r['database'] ~ "', alias: 'dbt_docs' }]", info=true) %}
  {% endif %}
{% endmacro %}
