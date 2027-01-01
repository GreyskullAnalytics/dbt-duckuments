"""Rewrites integration_tests/models/schema.yml for dbt 2.0, which rejects two forms that older dbt needs.
usage: python scripts/dbt2_yaml.py integration_tests/models/schema.yml
Only matches this project's schema.yml; update the patterns if that file changes."""
import sys

path = sys.argv[1]
s = open(path, newline="").read()
pairs = [
    ("relationships: {to: ref('stg_orders'), field: order_id}",
     "relationships: {arguments: {to: ref('stg_orders'), field: order_id}}"),
    ("        loaded_at_field: ordered_at\n        freshness:\n          warn_after: {count: 12, period: hour}\n          error_after: {count: 24, period: hour}\n",
     "        config:\n          loaded_at_field: ordered_at\n          freshness:\n            warn_after: {count: 12, period: hour}\n            error_after: {count: 24, period: hour}\n"),
]
for old, new in pairs:
    assert old in s, f"pattern not found: {old[:40]}"
    s = s.replace(old, new)
open(path, "w", newline="").write(s)
