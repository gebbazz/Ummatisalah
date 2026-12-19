"""SQLite-only helper for RP190 probe's explicit --sqlite-depth-probe option.
Not Wrangler, not Cloudflare D1 or a remote interface. Local temporary fixtures.
"""
import json
import os
import sqlite3
import sys

args = sys.argv[1:]
if args[:2] != ["d1", "execute"] or "--local" not in args or "--remote" in args:
    raise SystemExit("Only the local synthetic fixture probe is supported")
directory = args[args.index("--persist-to") + 1]
os.makedirs(directory, exist_ok=True)
db = sqlite3.connect(os.path.join(directory, "depth-probe.db"))
db.setlimit(sqlite3.SQLITE_LIMIT_EXPR_DEPTH, 100)
db.execute("PRAGMA foreign_keys=ON")
db.row_factory = sqlite3.Row
if "--file" in args:
    with open(args[args.index("--file") + 1], encoding="utf-8") as file:
        sql = file.read()
else:
    sql = args[args.index("--command") + 1]
try:
    buffer = ""
    results = []
    for line in sql.splitlines(True):
        buffer += line
        if sqlite3.complete_statement(buffer):
            cur = db.execute(buffer)
            results.append({"results": [dict(row) for row in cur.fetchall()]})
            buffer = ""
    if buffer.strip():
        cur = db.execute(buffer)
        results.append({"results": [dict(row) for row in cur.fetchall()]})
    db.commit()
    print(json.dumps(results))
except sqlite3.Error as error:
    db.rollback()
    print(f"SQLite depth-limited probe: {error}", file=sys.stderr)
    raise SystemExit(1)
finally:
    db.close()
