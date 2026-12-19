#!/usr/bin/env bash
# Sets dbt-duckuments up for a dbt project, personal or team, and writes a Dive file with the right database in it.
#
# usage: scripts/scaffold.sh [path-to-dbt-project]
# Everything is asked interactively. To skip the questions, pre-set DUCKUMENTS_MODE (personal|team),
# DUCKUMENTS_DB and DUCKUMENTS_OWNER in the environment.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
dest="${1:-.}"
ask() { # ask "question" "default" -> echoes answer
  local a; read -r -p "$1 [$2]: " a || true; echo "${a:-$2}"
}

mode="${DUCKUMENTS_MODE:-}"
if [ -z "$mode" ]; then
  echo "Personal: publish to a database that only you own (good for trying it out, or working alone)."
  echo "Team:     one shared database owned by a service account, published from CI (see templates/team-setup/README.md)."
  mode="$(ask 'Personal or team?' personal)"
fi

me="${USER:-me}"
case "$mode" in
  personal)
    db="${DUCKUMENTS_DB:-$(ask 'Database name' "duckuments_$(echo "$me" | tr 'A-Z.-' 'a-z__')")}"
    ;;
  team)
    db="${DUCKUMENTS_DB:-$(ask 'Shared database name' duckuments)}"
    owner="${DUCKUMENTS_OWNER:-$(ask 'MotherDuck username of the service account that owns it' duckuments_svc)}"
    mkdir -p "$dest/.github/workflows"
    ref="${DUCKUMENTS_REF:-main}"   # a tag such as v0.2.0-beta.2 once a release contains the reusable workflow
    sed -e "s/__OWNER__/$owner/" -e "s/__DB__/$db/" -e "s/__REF__/$ref/" -e "s#__PROJECT_DIR__#.#" -e "s#__PKG_REV__##" -e "s#__TARGET_DB__##" -e "s#__DBT_VARS__##" -e "s#__GH_ENV__##" "$here/templates/team-setup/duckuments-publish.yml" > "$dest/.github/workflows/duckuments-publish.yml"
    echo "Wrote $dest/.github/workflows/duckuments-publish.yml"
    ;;
  *) echo "Unknown mode: $mode (use personal or team)" >&2; exit 1 ;;
esac

# A copy of the Dive that points at that database. It is NOT published anywhere: import it yourself.
sed "s#path: 'md:your_database'#path: 'md:$db'#" "$here/dive/duckuments.tsx" > "$dest/duckuments-dive.tsx"
echo "Wrote $dest/duckuments-dive.tsx (REQUIRED_DATABASES points at md:$db)"

echo
echo "Add to your dbt_project.yml:"
echo "  vars:"
echo "    duckuments_database: $db"
[ "$mode" = team ] && echo "    duckuments_owner: $owner"
echo
echo "Then:  dbt run-operation duckuments.setup     # checks where it would write, writes nothing"
echo "       dbt run-operation duckuments.publish"
if [ "$mode" = team ]; then
  echo
  echo "Also: add the 'docs' output from $here/templates/team-setup/profiles.yml to your profiles.yml,"
  echo "      set the repo secret MOTHERDUCK_TOKEN_DUCKUMENTS, and read templates/team-setup/README.md."
else
  echo
  echo "Personal databases are private to you. Several people each using one end up with separate copies."
fi
