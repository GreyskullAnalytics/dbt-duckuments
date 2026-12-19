"""Checks that guides/duckuments.md names every table and column that macros/tables.sql defines.
usage: python scripts/check_guide.py"""
import re, sys

ddl = open('macros/tables.sql', encoding='utf-8').read().split('duckuments__ensure_tables')[0]
guide = open('guides/duckuments.md', encoding='utf-8').read()
missing = []
tables = re.findall(r"^    '(\w+)': key \+ (\[.*?\])(?:,\n|\n  \}\))", ddl, re.S | re.M)
for table, cols in tables:
    if f'`{table}`' not in guide:
        missing.append(f'table {table}')
    for col in re.findall(r"\['(\w+)', '\w+'\]", cols):
        if not re.search(rf'\b{col}\b', guide):
            missing.append(f'{table}.{col}')
print(f'{len(tables)} tables checked')
if len(tables) != 7:
    missing.append('expected 7 tables in tables.sql')
for m in missing:
    print('missing from guides/duckuments.md:', m)
sys.exit(1 if missing else 0)
