#!/usr/bin/env bash
# Builds and deploys the website to Cloudflare Workers (free plan).
# OpenNext copies every apps/web/.env* value into the Worker, so .env.local is moved aside first.
# Server secrets are set once with: npx wrangler secret put NAME
set -euo pipefail
cd "$(dirname "$0")/../../apps/web"
if [ -f .env.local ]; then
  mv .env.local .env-local.aside
  trap 'mv .env-local.aside .env.local' EXIT
fi
npx opennextjs-cloudflare build
# SKIP_CACHE=1 uploads without filling the KV page cache, for when the day's free KV writes are used up.
if [ -n "${SKIP_CACHE:-}" ]; then
  OPEN_NEXT_DEPLOY=true npx wrangler deploy
else
  npx opennextjs-cloudflare deploy
fi
