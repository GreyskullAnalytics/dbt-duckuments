"""Check the tables the integration project published. Used by CI and by contributors.

usage: python scripts/check_published.py <own.duckdb> [<shared.duckdb>] [--layer=type,type]
--layer: the files from integration_tests/semantic were added, and these node types are expected from them
(semantic_model, metric, saved_query, unit_test). What dbt puts in its graph differs by version.
"""
import sys

import duckdb


def one(con, sql):
    return con.execute(sql).fetchone()[0]


def check(path, layer=None):
    semantic = layer is not None
    con = duckdb.connect(path, read_only=True)
    problems = []
    nodes = one(con, "select count(*) from dbtdocs.nodes")
    # the extra files add a time spine model plus one node, and one edge, per expected layer type
    want_nodes = 9 + (1 + len(layer) if semantic else 0)
    want_edges = 9 + (len(layer) if semantic else 0)
    if nodes != want_nodes:
        problems.append(f"expected {want_nodes} nodes, found {nodes}")
    if one(con, "select count(*) from dbtdocs.tests") != 6:
        problems.append("expected 6 tests")
    if one(con, "select count(*) from dbtdocs.edges") != want_edges:
        problems.append(f"expected {want_edges} edges")
    if semantic:
        got = dict(con.execute("select resource_type, count(*) from dbtdocs.nodes where resource_type in ('semantic_model','metric','saved_query','unit_test') group by 1").fetchall())
        if got != {t: 1 for t in layer}:
            problems.append(f"semantic layer nodes wrong: {got}")
        if one(con, "select count(*) from dbtdocs.nodes where resource_type in ('semantic_model','metric','saved_query','unit_test') and details_json is null") != 0:
            problems.append("a semantic layer node has no details_json")
    if one(con, "select count(*) from dbtdocs.project where project_name is null or environment is null") != 0:
        problems.append("project row without a key")
    if one(con, "select count(*) from dbtdocs.columns where exists_in_database and data_type is null") != 0:
        problems.append("a column that exists has no type")
    if one(con, "select count(*) from dbtdocs.nodes where resource_type = 'exposure' and owner_email is null") != 0:
        problems.append("exposure owner email missing")
    if one(con, "select count(*) from dbtdocs.nodes where resource_type = 'source' and freshness_json is null") != 0:
        problems.append("source freshness missing")
    if one(con, "select count(*) from dbtdocs.nodes where resource_type = 'model' and raw_sql is null") != 0:
        problems.append("a model has no source SQL")
    h = con.execute("select models, tests, columns_total, columns_described from dbtdocs.history order by published_at desc limit 1").fetchall()
    if not h or h[0][0] != (6 if semantic else 5) or h[0][1] != 6 or not h[0][2]:
        problems.append(f"history row missing or wrong: {h}")
    return problems


args = [a for a in sys.argv[1:] if not a.startswith("--layer=")]
layer = next((a.split("=", 1)[1].split(",") for a in sys.argv[1:] if a.startswith("--layer=")), None)
own = check(args[0], layer)
shared = check(args[1], layer) if len(args) > 1 else []
for p in own:
    print("own database:", p)
for p in shared:
    print("shared database:", p)
if own or shared:
    sys.exit(1)
print("published tables look right")
