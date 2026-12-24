#!/usr/bin/env bash
# Builds the newest commit of the branch and switches the site to it. Run by getfoss-update.timer.
# Rebuild the same commit (after editing /etc/getfoss.env): sudo FORCE=1 getfoss-update
set -Eeuo pipefail # -E: the ERR trap below also covers failures inside as()

REPO="${REPO:-https://github.com/Setups-Works/getfoss.git}"
BRANCH="${BRANCH:-main}"
BASE="${BASE:-/opt/getfoss}"
ENV_FILE="${ENV_FILE:-/etc/getfoss.env}"

exec 9>"$BASE/lock"
flock 9 # a manual run waits for a timer run, and the other way round

sha="$(git ls-remote "$REPO" "refs/heads/$BRANCH" | cut -f1)"
[ -n "$sha" ] || { echo "Branch $BRANCH not found" >&2; exit 1; }
old="$(readlink "$BASE/current" || true)"
if [ -z "${FORCE:-}" ]; then
  [ "$old" = "$BASE/releases/$sha" ] && exit 0
  [ "$(cat "$BASE/failed" 2>/dev/null)" = "$sha" ] && exit 0 # don't rebuild a broken commit every 5 minutes
fi

# Read the settings literally, so $ and # in passwords are kept. NEXT_PUBLIC_* are needed at build time.
while IFS= read -r line || [ -n "$line" ]; do
  [[ $line =~ ^[A-Z_][A-Z0-9_]*=. ]] && export "${line?}"
done < "$ENV_FILE"

dir="$BASE/releases/$sha"
[ "$dir" = "$old" ] && dir="$dir-$(date +%s)" # never rebuild the folder being served
rm -rf "$dir"
trap 'echo "$sha" > "$BASE/failed"; rm -rf "$dir"' ERR
as() { runuser -u getfoss -- "$@"; }
as git clone --quiet --depth 1 --branch "$BRANCH" "$REPO" "$dir"
cd "$dir"
as npm ci --no-audit --no-fund
# Admin data and the GitHub cache live outside the release, so updates keep them.
# Linked before the build, which reads the admin data (hidden and blocked apps) for the prerendered pages.
rm -rf apps/web/.data apps/web/.cache
as ln -s "$BASE/shared/data" apps/web/.data
as ln -s "$BASE/shared/cache" apps/web/.cache
as npm run build
trap - ERR

ln -sfn "$dir" "$BASE/current"
systemctl restart getfoss.service
if ! curl -fsS --retry 30 --retry-delay 2 --retry-all-errors -o /dev/null http://127.0.0.1:3000/; then
  echo "New version does not answer, going back" >&2
  echo "$sha" > "$BASE/failed"
  if [ -n "$old" ]; then
    ln -sfn "$old" "$BASE/current"
    systemctl restart getfoss.service
    rm -rf "$dir"
  fi
  exit 1
fi
rm -f "$BASE/failed"

# Keep this release and the previous one.
for r in "$BASE"/releases/*; do
  [ "$r" = "$dir" ] || [ "$r" = "$old" ] || rm -rf "$r"
done
echo "Deployed $sha"
