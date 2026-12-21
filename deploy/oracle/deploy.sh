#!/usr/bin/env bash
# Deploys the newest commit on origin/main to the Oracle server now, instead of waiting for the 5-minute timer.
#   git push origin main && npm run deploy:oracle
# Settings (optional, in your shell or deploy/deploy.env): ORACLE_HOST (default getfoss.space), ORACLE_USER (ubuntu),
# ORACLE_KEY (~/.ssh/getfoss-oracle).
set -euo pipefail
cd "$(dirname "$0")/../.."
[ -f deploy/deploy.env ] && { set -a; . deploy/deploy.env; set +a; }
HOST="${ORACLE_HOST:-getfoss.space}"
USER_="${ORACLE_USER:-ubuntu}"
KEY="${ORACLE_KEY:-$HOME/.ssh/getfoss-oracle}"

local_sha="$(git rev-parse HEAD)"
remote_sha="$(git ls-remote origin refs/heads/main | cut -f1)"
[ "$local_sha" = "$remote_sha" ] || echo "Note: this checkout is not at origin/main; the server builds origin/main (${remote_sha:0:7})."

echo "→ Building ${remote_sha:0:7} on $HOST"
ssh -i "$KEY" "$USER_@$HOST" 'sudo getfoss-update && echo "now serving: $(basename "$(readlink /opt/getfoss/current)")" && systemctl is-active getfoss'
