#!/usr/bin/env bash
# Runs the integration project against each dbt-core / dbt-duckdb pair, in throwaway virtualenvs (needs uv).
# usage: scripts/matrix.sh            # all pairs
#        scripts/matrix.sh 1.6 1.12   # just those
# Results are printed one line per pair. Work happens under ${TMPDIR:-/tmp}/duckuments-matrix.
set -u
repo="$(cd "$(dirname "$0")/.." && pwd)"
base="${TMPDIR:-/tmp}/duckuments-matrix"
pairs=("1.6:3.11" "1.7:3.11" "1.8:3.11" "1.9:3.12" "1.10:3.12" "1.11:3.12" "1.12:3.12" "2.0:3.12" "full:3.12")   # 2.0 = dbt OSS (package dbt-oss); full = the full dbt (package dbt, formerly Fusion)
want=("$@")

run_one() {
  local v="$1" py="$2" root="$base/core-$1"
  rm -rf "$root"; mkdir -p "$root"
  cp -r "$repo" "$root/pkg"
  rm -rf "$root/pkg/integration_tests/"{target,dbt_packages,logs,package-lock.yml} "$root/pkg/dive" "$root/pkg/assets" "$root/pkg/.git" "$root/pkg/jaffle-shop"
  (cd "$root" && uv venv -q --python "$py" venv && if [ "$v" = 2.0 ]; then   # dbt OSS (the released dbt Core v2): DuckDB is built in, no dbt-duckdb (the duckdb module is only for check_published.py)
      VIRTUAL_ENV="$PWD/venv" uv pip install -q "dbt-oss==2.0.*" duckdb
    elif [ "$v" = full ]; then   # the full dbt (was Fusion), DuckDB built in too
      VIRTUAL_ENV="$PWD/venv" uv pip install -q "dbt==2.*" duckdb
    else
      VIRTUAL_ENV="$PWD/venv" uv pip install -q "dbt-core==$v.*" "dbt-duckdb==$v.*"
    fi) >"$root/inst.log" 2>&1 \
    || { echo "$v FAIL (install, see $root/inst.log)"; return; }
  cd "$root/pkg/integration_tests"
  case "$v" in 1.6|1.7) sed -i 's/data_tests:/tests:/' models/schema.yml ;; 2.0|full) python "$root/pkg/scripts/dbt2_yaml.py" models/schema.yml ;; esac   # older dbt calls them "tests"
  # semantic layer files need dbt 1.8+. What reaches the graph differs: unit tests are only in it from 1.12, 2.0 ignores the legacy semantic YAML.
  sem=""; case "$v" in 1.6|1.7) ;; 1.8|1.9|1.10|1.11) sem="--layer=semantic_model,metric,saved_query" ;; 2.0|full) sem="--layer=unit_test" ;; *) sem="--layer=semantic_model,metric,saved_query,unit_test" ;; esac
  [ -n "$sem" ] && cp semantic/* models/
  export DBT_SEND_ANONYMOUS_USAGE_STATS=false DUCKUMENTS_DB="$root/t.duckdb" DUCKUMENTS_SHARED="$root/shared.duckdb" PATH="$root/venv/$([ -d "$root/venv/Scripts" ] && echo Scripts || echo bin):$PATH"
  local fail=""
  if ! dbt deps >deps.log 2>&1; then
    if [ -d "$root/venv/Scripts" ]; then   # Windows cannot make the symlink for a local package: copy it instead
      mkdir -p dbt_packages/duckuments && cp -r ../macros ../dbt_project.yml dbt_packages/duckuments/
    else fail="$fail deps"; fi
  fi
  dbt build >build.log 2>&1                                                      || fail="$fail build"
  dbt run --select stg_orders >run.log 2>&1                                      || fail="$fail partial-run"
  dbt docs generate >docs.log 2>&1                                               || fail="$fail docs-generate"
  dbt run-operation duckuments.publish >pub0.log 2>&1                            || fail="$fail publish"
  dbt run-operation duckuments.publish --args '{database: shared}' >pub1.log 2>&1 || fail="$fail publish-shared"
  [ -z "$fail" ] && { python "$root/pkg/scripts/check_published.py" "$root/t.duckdb" "$root/shared.duckdb" $sem >chk.log 2>&1 || fail="$fail check"; }
  [ -z "$fail" ] && echo "$v PASS" || echo "$v FAIL ($fail; logs in $PWD)"
}

for p in "${pairs[@]}"; do
  v="${p%%:*}"; py="${p##*:}"
  if [ ${#want[@]} -eq 0 ] || printf '%s\n' "${want[@]}" | grep -qx "$v"; then run_one "$v" "$py"; fi
done
