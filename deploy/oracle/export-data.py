#!/usr/bin/env python3
"""Copies the admin data out of DynamoDB into the file format the site reads without DDB_TABLE.

    python3 deploy/oracle/export-data.py REGION [TABLE] > admin.json

Needs a working AWS CLI login. Read-only.
"""
import json
import subprocess
import sys


def value(v):
    (kind, data), = v.items()
    if kind in ("S", "BOOL"):
        return data
    if kind == "N":
        return float(data) if any(c in data for c in ".eE") else int(data)
    if kind == "NULL":
        return None
    if kind == "L":
        return [value(x) for x in data]
    if kind == "M":
        return {k: value(x) for k, x in data.items()}
    if kind == "SS":
        return data
    if kind == "NS":
        return [value({"N": x}) for x in data]
    raise ValueError(f"unsupported DynamoDB type {kind}")


def convert(items):
    return {i["pk"]["S"]: value(i["value"]) for i in items if "value" in i}


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    table = sys.argv[2] if len(sys.argv) > 2 else "getfoss-admin"
    out = subprocess.run(
        ["aws", "dynamodb", "scan", "--table-name", table, "--region", sys.argv[1], "--output", "json"],
        check=True, capture_output=True, text=True,
    ).stdout
    data = convert(json.loads(out)["Items"])
    json.dump(data, sys.stdout, indent=1)
    print(f"Exported {len(data)} keys", file=sys.stderr)
