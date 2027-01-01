#!/usr/bin/env bash
# Copies the dbt-duckuments Dive blueprint into a MotherDuck Blueprints repository.
# usage: scripts/scaffold_blueprint.sh path/to/your-blueprints-repo
# Adds dives/duckuments/ (blueprint.yml plus the Dive as src/dive.tsx). If the target has no motherduck.yml or deploy
# workflow yet, the ones from templates/dive-blueprint/ are copied too. Nothing is overwritten.
set -eu
repo="$(cd "$(dirname "$0")/.." && pwd)"
dest="${1:?usage: scaffold_blueprint.sh <path to a Blueprints repository>}"
tpl="$repo/templates/dive-blueprint"
mkdir -p "$dest/dives/duckuments/src" "$dest/.github/workflows"
cp "$tpl/dives/duckuments/blueprint.yml" "$dest/dives/duckuments/blueprint.yml"
cp "$repo/dive/duckuments.tsx" "$dest/dives/duckuments/src/dive.tsx"
[ -e "$dest/motherduck.yml" ] || cp "$tpl/motherduck.yml" "$dest/motherduck.yml"
[ -e "$dest/.github/workflows/deploy_blueprints.yaml" ] || cp "$tpl/.github/workflows/deploy_blueprints.yaml" "$dest/.github/workflows/deploy_blueprints.yaml"
echo "Added dives/duckuments to $dest. Set the duckuments_database variable in dives/duckuments/blueprint.yml, then run: md-blueprints validate"
