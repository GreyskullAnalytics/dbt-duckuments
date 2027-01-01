{#- Quote a value as a SQL string literal, or NULL. DuckDB strings only need ' doubled. -#}
{%- macro duckuments__q(val) -%}
  {%- if val is none -%}NULL
  {%- else -%}'{{ val | string | replace("'", "''") }}'
  {%- endif -%}
{%- endmacro -%}

{#- Quote a boolean. -#}
{%- macro duckuments__b(val) -%}
  {%- if val -%}true{%- else -%}false{%- endif -%}
{%- endmacro -%}

{#- Render any value as a SQL literal: NULL, true/false, a bare number or a quoted string. -#}
{%- macro duckuments__v(val) -%}
  {%- if val is none -%}NULL
  {%- elif val is boolean -%}{{ 'true' if val else 'false' }}
  {%- elif val is number -%}{{ val }}
  {%- else -%}'{{ val | string | replace("'", "''") }}'
  {%- endif -%}
{%- endmacro -%}

{#- Render one "(a, b, c)" row for a table definition (list of [name, type]) from a dict. Missing keys become NULL. -#}
{%- macro duckuments__row(cols, d) -%}
  {%- set out = [] -%}
  {%- for c in cols -%}{%- do out.append(duckuments.duckuments__v(d.get(c[0]))) -%}{%- endfor -%}
  ({{ out | join(', ') }})
{%- endmacro -%}

{#- Insert pre-rendered rows in batches. -#}
{%- macro duckuments__insert(relation, columns, rows, batch=200) -%}
  {%- if rows | length > 0 -%}
    {%- for i in range(0, rows | length, batch) -%}
      {%- do run_query('insert into ' ~ relation ~ ' (' ~ columns | join(', ') ~ ') values ' ~ rows[i:i + batch] | join(',\n')) -%}
    {%- endfor -%}
  {%- endif -%}
{%- endmacro -%}

{#- Column names of a table definition. -#}
{%- macro duckuments__names(cols) -%}
  {%- set out = [] -%}{%- for c in cols -%}{%- do out.append(c[0]) -%}{%- endfor -%}{{ return(out) }}
{%- endmacro -%}

{#- Rows for the column staging table: (unique_id, name, description, declared type, tags, meta). -#}
{%- macro duckuments__stage_cols(uid, cols) -%}
  {%- set out = [] -%}
  {%- for cname, c in (cols or {}).items() -%}
    {%- do out.append('(' ~ [duckuments.duckuments__q(uid), duckuments.duckuments__q(c.name or cname), duckuments.duckuments__q(c.description or ''), duckuments.duckuments__q(c.data_type), duckuments.duckuments__q(tojson(c.tags or [])), duckuments.duckuments__q(tojson(c.meta or {}))] | join(', ') ~ ')') -%}
  {%- endfor -%}
  {{ return(out) }}
{%- endmacro -%}
