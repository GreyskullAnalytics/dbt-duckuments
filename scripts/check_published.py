"""Check the tables the integration project published. Used by CI and by contributors.

usage: python scripts/check_published.py <own.duckdb> [<shared.duckdb>]
"""
import sys

import duckdb


def one(con, sql):
    return con.execute(sql).fetchone()[0]


def check(path):
    con = duckdb.connect(path, read_only=True)
    problems = []
    nodes = one(con, "select count(*) from duckuments.nodes")
    if nodes != 9:
        problems.append(f"expected 9 nodes, found {nodes}")
    if one(con, "select count(*) from duckuments.tests") != 6:
        problems.append("expected 6 tests")
    if one(con, "select count(*) from duckuments.edges") != 9:
        problems.append("expected 9 edges")
    if one(con, "select count(*) from duckuments.project where project_name is null or environment is null") != 0:
        problems.append("project row without a key")
    if one(con, "select count(*) from duckuments.columns where exists_in_database and data_type is null") != 0:
        problems.append("a column that exists has no type")
    if one(con, "select count(*) from duckuments.nodes where resource_type = 'exposure' and owner_email is null") != 0:
        problems.append("exposure owner email missing")
    if one(con, "select count(*) from duckuments.nodes where resource_type = 'source' and freshness_json is null") != 0:
        problems.append("source freshness missing")
    if one(con, "select count(*) from duckuments.nodes where resource_type = 'model' and raw_sql is null") != 0:
        problems.append("a model has no source SQL")
    return problems


own = check(sys.argv[1])
shared = check(sys.argv[2]) if len(sys.argv) > 2 else []
for p in own:
    print("own database:", p)
for p in shared:
    print("shared database:", p)
if own or shared:
    sys.exit(1)
print("published tables look right")
