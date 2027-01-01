{#
  Guards against the "two copies" trap on MotherDuck, where only the account that owns a database can write to it.

  - If the connection is MotherDuck and the target database is a share, it stops with an explanation (a share is read-only).
  - If you set the var duckuments_owner, it stops when the connected account is a different one. Set it in the
    team setup so that nobody publishes to their own private duckuments database by accident.

  It cannot tell whether a database with the same name exists in someone else's account, which is why duckuments_owner exists.
#}
{% macro duckuments__check_owner(db) %}
  {% if execute %}
    {% set expected = var('duckuments_owner', none) %}
    {% if expected %}
      {% set who = run_query('select current_user') %}
      {% set me = who.columns[0].values()[0] %}
      {% if me != expected %}
        {% do exceptions.raise_compiler_error("duckuments: this connection is the account '" ~ me ~ "', but duckuments_owner is '" ~ expected ~ "'. Publish with the shared service account's token so every project writes to one database. See docs/06-teams.md in the dbt-duckuments repository.") %}
      {% endif %}
    {% endif %}
    {% if (target.path or '').startswith('md:') %}
      {% set kind = run_query("select type from md_all_databases() where alias = '" ~ (db | replace("'", "''")) ~ "'") %}
      {% if kind.rows | length > 0 and kind.columns[0].values()[0] == 'motherduck share' %}
        {% do exceptions.raise_compiler_error("duckuments: '" ~ db ~ "' is a share, and shares are read-only. Only the account that owns the database can write to it. Publish with that account's token. See templates/team-setup/README.md.") %}
      {% endif %}
    {% endif %}
  {% endif %}
{% endmacro %}
