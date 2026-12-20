#!/usr/bin/env bash
# Copies the admin secrets from deploy/deploy.env (or ENV_FILE) to the Cloudflare Worker. Prints names only.
set -euo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
set -a
. "${ENV_FILE:-$root/deploy/deploy.env}"
set +a
cd "$root/apps/web"
python3 -I -c '
import json, os, sys
names = ["ADMIN_USERS", "ADMIN_PASSWORD", "ADMIN_SESSION_SECRET", "ADMIN_SCAN_SECRET"]
missing = [n for n in names if not os.environ.get(n)]
if missing: sys.exit("Not set in the env file: " + ", ".join(missing))
print("Uploading: " + ", ".join(names), file=sys.stderr)
# the Sponsor page is optional: uploaded only when set
names += [n for n in ("RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET") if os.environ.get(n)]
print(json.dumps({n: os.environ[n] for n in names}))
' | ${WRANGLER:-npx wrangler} secret bulk
