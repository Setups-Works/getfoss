#!/usr/bin/env python3
"""Loads admin data (analytics, settings, sponsors, submissions...) into Supabase. Run schema.sql first.

    SUPABASE_URL=... SUPABASE_SECRET_KEY=... python3 deploy/cloudflare/import-data.py admin.json

admin.json comes from deploy/oracle/export-data.py. Existing keys with the same name are replaced.
"""
import json
import os
import sys
import urllib.request

if len(sys.argv) != 2:
    sys.exit(__doc__)
url, key = os.environ["SUPABASE_URL"].rstrip("/"), os.environ["SUPABASE_SECRET_KEY"]
with open(sys.argv[1]) as f:
    data = json.load(f)
for pk, value in data.items():
    urllib.request.urlopen(urllib.request.Request(
        f"{url}/rest/v1/getfoss_kv?on_conflict=pk",
        data=json.dumps({"pk": pk, "value": value}).encode(),
        headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json",
                 "Prefer": "resolution=merge-duplicates,return=minimal"},
    ), timeout=30)
print(f"Imported {len(data)} keys")
