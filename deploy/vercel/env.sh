#!/usr/bin/env bash
# Adds every production setting to the Vercel project: the admin values from deploy/deploy.env (or ENV_FILE),
# and the Supabase secret key, which it asks for without showing it. Prints names only.
# Needs `vercel link` at the repository root first. Redeploy afterwards: vercel deploy --prod
set -euo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
set -a
. "${ENV_FILE:-$root/deploy/deploy.env}"
set +a
cd "$root"
if [ -z "${SUPABASE_SECRET_KEY:-}" ]; then
  read -rsp "Paste the Supabase secret key (hidden), then press Enter: " SUPABASE_SECRET_KEY
  echo
fi
SUPABASE_URL="${SUPABASE_URL:-https://fdjgfaamfsyfvxahynwg.supabase.co}"
for name in SUPABASE_URL SUPABASE_SECRET_KEY ADMIN_USERS ADMIN_PASSWORD ADMIN_SESSION_SECRET ADMIN_SCAN_SECRET; do
  [ -n "${!name:-}" ] || { echo "Not set: $name" >&2; exit 1; }
  printf '%s' "${!name}" | ${VERCEL_BIN:-vercel} env add "$name" production --force
done
# the Sponsor page is optional: added only when set
for name in RAZORPAY_KEY_ID RAZORPAY_KEY_SECRET RAZORPAY_WEBHOOK_SECRET STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET; do
  [ -z "${!name:-}" ] || printf '%s' "${!name}" | ${VERCEL_BIN:-vercel} env add "$name" production --force
done
