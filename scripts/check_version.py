"""Checks that the version is the same everywhere it is written.
usage: python scripts/check_version.py [tag, for example v0.1.0]"""
import re, sys

def grab(path, pattern):
    m = re.search(pattern, open(path, encoding="utf-8").read(), re.M)
    return m.group(1) if m else None

found = {
    'dbt_project.yml': grab('dbt_project.yml', r'^version: "([^"]+)"'),
    'macros/publish.sql': grab('macros/publish.sql', r"q\('(\d[^']*)'\)"),
    'dive/duckuments.tsx': grab('dive/duckuments.tsx', r"const VERSION = '([^']+)'"),
    'CHANGELOG.md': grab('CHANGELOG.md', r'^## (\S+)'),
    'macros/setup_ci.sql': grab('macros/setup_ci.sql', r"ref='v([^']+)'"),
}
if len(sys.argv) > 1:
    found['tag'] = sys.argv[1].lstrip('v')
for k, v in found.items():
    print(f'{k}: {v}')
sys.exit(0 if len(set(found.values())) == 1 and None not in found.values() else 1)
